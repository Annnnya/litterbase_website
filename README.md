# LitterBase

Website for LitterBase, the litter-picking robot built at the Leukerbad Robotics Hackathon 2026.

**Live site:** https://annnnya.github.io/litterbase_website/

## Preview locally

```
python -m http.server 8000
```

Then open http://localhost:8000. Pages use hash routes (`#/team`, `#/technology`, …).

## Editing

- Gallery photos: `gallery.js` (web-sized images in `assets/gallery/web/`)
- Team members and contacts: the `team` page in `index.html`
- The pilot inquiry form is commented out in `index.html` because no endpoint is connected; re-enable it together with the `inquiry.js` script tag.

## Source code of the robot

- Computer vision + arm alignment: https://github.com/AlessandroPorteri/Hackathon-Project
- Trash pickup: https://github.com/PaulLefeuvre/Trash_pickup
- Autonomous navigation: https://github.com/JustinLungu/D1W-Robodog-Autonomous-Nav

Mountain photo sources and licenses: `assets/mountain-bank/credits.json`.
