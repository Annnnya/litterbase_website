// Gallery on the Company page. Add photos as ['image path or direct URL', 'caption'].
const GALLERY = [
  ['assets/gallery/web/DSC00935.webp', 'The LitterBase team with the robot dog'],
  ['assets/gallery/web/DSC00902.webp', 'Integrating the arm with the AgiBot'],
  ['assets/gallery/web/DSC00819.webp', 'Making the arm work'],
  ['assets/gallery/web/DSC00808.webp', 'Wiring it all together'],
  ['assets/gallery/web/DSC00805.webp', 'Hacking through the night'],
  ['assets/gallery/web/DSC00870.webp', 'Testing the gripper'],
  ['assets/gallery/web/DSC00794.webp', 'Leukerbad, Valais'],
  ['assets/gallery/web/DSC00801.webp', 'Leukerbad, Valais'],
  ['assets/gallery/web/DSC00914.webp', 'Leukerbad, Valais'],
  ['assets/gallery/web/DSC00829.webp', 'First snow in the valley']
];

(() => {
  const grid = document.getElementById('gallery-grid');
  const box = document.getElementById('lightbox');
  if (!grid || !box) return;
  const big = box.querySelector('img');
  const caption = box.querySelector('p');

  for (const [src, text] of GALLERY) {
    const figure = document.createElement('figure');
    const img = document.createElement('img');
    img.src = src;
    img.alt = text || 'Hackathon photo';
    img.loading = 'lazy';
    img.decoding = 'async';
    figure.append(img);
    if (text) {
      const label = document.createElement('figcaption');
      label.textContent = text;
      figure.append(label);
    }
    figure.tabIndex = 0;
    const open = () => {
      big.src = src;
      big.alt = img.alt;
      caption.textContent = text || '';
      box.showModal();
    };
    figure.addEventListener('click', open);
    figure.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
    });
    grid.append(figure);
  }
  box.addEventListener('click', () => box.close());
})();
