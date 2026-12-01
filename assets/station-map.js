(() => {
  const map = document.querySelector('.station-map');
  const canvas = map.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = 1536;
  const height = 1024;
  const base = [322, 777];
  const departure = [366, 774];
  const fleet = [
    { color: '#f3cb73', points: [base, departure, [347,729], [319,686], [282,634], [265,588], [252,531], [228,502], [191,477], [159,444], [137,385], [118,346], [86,319], [56,289], [48,253], [54,208], [51,174], [28,124]] },
    { color: '#a1e7b8', points: [base, departure, [371,732], [386,694], [421,648], [433,598], [449,543], [467,494], [494,443], [533,389], [547,350], [562,322], [594,311], [624,292], [635,258], [641,220], [669,170], [687,129], [715,90], [762,66]] },
    { color: '#9cdef5', points: [base, departure, [409,776], [456,761], [506,745], [560,723], [613,698], [667,683], [704,690], [750,694], [792,683], [838,664], [882,655], [927,642], [979,624], [1018,613], [1044,590], [1059,566], [1099,542], [1135,522], [1187,513], [1236,513], [1306,497]] }
  ];

  const units = [...map.querySelectorAll('[data-unit]')];
  const slider = map.querySelector('.station-slider');
  const play = map.querySelector('.station-play');
  const links = map.querySelector('.station-links');
  const status = map.querySelector('[data-station-status]');
  const pickups = map.querySelector('[data-station-pickups]');
  const reports = map.querySelector('[data-station-reports]');
  const max = Number(slider.max) / 1000;
  const stops = [{ time: 5, distance: .28 }, { time: 10, distance: .57 }, { time: 15, distance: .83 }];
  const dwell = 1.2;
  const transmit = 1.05;
  const turn = 19;
  const dock = 29;
  let selected = 0;
  let time = 0;
  let frame = 0;
  let start = 0;

  for (const robot of fleet) {
    let total = 0;
    robot.distances = robot.points.map(([x,y], index) => {
      if (index) {
        const [px, py] = robot.points[index - 1];
        total += Math.hypot(x - px, y - py);
      }
      return total;
    });
    robot.length = total;
  }

  function mix(a, b, t) { return a + (b - a) * t; }
  function at(robot, fraction) {
    const distance = fraction * robot.length;
    const index = Math.max(1, robot.distances.findIndex(value => value >= distance));
    const ratio = (distance - robot.distances[index - 1]) / (robot.distances[index] - robot.distances[index - 1]);
    const [x,y] = robot.points[index - 1];
    const [nx,ny] = robot.points[index];
    return [mix(x,nx,ratio), mix(y,ny,ratio)];
  }

  function state(robot, index) {
    const elapsed = time - index;
    let fraction = 0;
    let stage = 'Docked';
    let previousTime = 0;
    let previousDistance = 0;
    if (elapsed > 0 && elapsed < turn) {
      stage = 'Patrolling';
      for (const stop of [...stops, { time: turn, distance: 1 }]) {
        if (elapsed <= stop.time) {
          fraction = mix(previousDistance, stop.distance, (elapsed - previousTime) / (stop.time - previousTime));
          break;
        }
        if (elapsed < stop.time + dwell) {
          fraction = stop.distance;
          stage = 'Collecting';
          break;
        }
        previousTime = stop.time + dwell;
        previousDistance = stop.distance;
      }
    } else if (elapsed >= turn && elapsed < dock) {
      fraction = (dock - elapsed) / (dock - turn);
      stage = 'Returning to base';
    }
    const collected = stops.filter(stop => elapsed >= stop.time + .7).length;
    const received = stops.filter(stop => elapsed >= stop.time + .7 + transmit).length;
    const packet = stops.find(stop => elapsed >= stop.time + .7 && elapsed < stop.time + .7 + transmit);
    return { position: at(robot, fraction), stage, collected, received,
      packet: packet ? (elapsed - packet.time - .7) / transmit : null };
  }

  function line(points, color, weight, dash = []) {
    ctx.beginPath();
    points.forEach(([x,y], index) => index ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function circle([x,y], radius, fill, border) {
    ctx.beginPath();
    ctx.arc(x,y,radius,0,Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (border) { ctx.strokeStyle = border; ctx.lineWidth = 3; ctx.stroke(); }
  }

  function draw() {
    const states = fleet.map(state);
    const scale = Math.min(devicePixelRatio || 1, 2);
    const pixels = Math.round(canvas.clientWidth * scale);
    if (pixels > 0) {
      if (canvas.width !== pixels) {
        canvas.width = pixels;
        canvas.height = Math.round(pixels * height / width);
      }
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const marker = Math.max(1, 900 / canvas.clientWidth);
      fleet.forEach((robot, index) => {
        const robotState = states[index];
        line(robot.points, '#14241c', index === selected ? 12 : 9);
        line(robot.points, robot.color, index === selected ? 6 : 3, [13, 10]);
        for (const [stopIndex, stop] of stops.entries()) {
          circle(at(robot, stop.distance), 6 * marker,
            stopIndex < robotState.collected ? robot.color : '#18261d', robot.color);
        }
        if (links.checked && robotState.stage !== 'Docked') {
          line([robotState.position, base], robot.color + '9a', 2.5, [5, 12]);
          if (robotState.packet !== null) {
            const [x,y] = robotState.position;
            const p = robotState.packet;
            circle([mix(x,base[0],p), mix(y,base[1],p)], 7 * marker, '#fff1c7', '#172219');
          }
        }
      });
      circle(base, 17 * marker, null, '#f2dfbd');
      fleet.forEach((robot, index) => {
        const robotState = states[index];
        if (robotState.stage === 'Docked') return;
        const [x,y] = robotState.position;
        circle(robotState.position, 15 * marker, '#151f18', robot.color);
        ctx.font = `bold ${17 * marker}px system-ui`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = robot.color;
        ctx.fillText(String(index + 1), x, y);
      });
    }
    const robot = states[selected];
    status.textContent = `${robot.stage} · ${robot.collected} collected`;
    const total = states.reduce((count, item) => count + item.collected, 0);
    pickups.textContent = `${total} ${total === 1 ? 'item' : 'items'}`;
    reports.textContent = `${states.reduce((count,item) => count + item.received, 0)} received`;
    slider.setAttribute('aria-valuetext', time === 0 ? 'Mission start' : time === max ? 'Mission complete' : `${Math.floor(time)} seconds into mission`);
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    play.textContent = time >= max ? 'Replay mission' : time > 0 ? 'Resume mission' : 'Play mission';
  }

  function animate(now) {
    time = Math.min((now - start) / 1000, max);
    slider.value = Math.round(time * 1000);
    draw();
    if (time < max) frame = requestAnimationFrame(animate);
    else pause();
  }

  play.addEventListener('click', () => {
    if (frame) { pause(); return; }
    if (time >= max) time = 0;
    start = performance.now() - time * 1000;
    play.textContent = 'Pause mission';
    frame = requestAnimationFrame(animate);
  });
  slider.addEventListener('input', () => {
    time = Number(slider.value) / 1000;
    pause();
    draw();
  });
  units.forEach((button, i) => {
    button.style.setProperty('--route-color', fleet[i].color);
    button.addEventListener('click', () => {
      selected = i;
      for (const unit of units) unit.setAttribute('aria-pressed', String(unit === button));
      draw();
    });
  });
  links.addEventListener('change', draw);
  addEventListener('hashchange', () => {
    if (map.closest('[hidden]')) pause();
    else draw();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) pause();
    }).observe(map);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(canvas);
  else addEventListener('resize', draw);
  draw();
})();
