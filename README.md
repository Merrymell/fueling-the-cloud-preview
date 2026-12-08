# Fueling the Cloud

A scrollytelling site about AI data centers, electricity and the environment.
Communication Design, Carnegie Mellon University. Team Jayna, Darcy and Grace.

## Open it

The site reads pixels from its cloud images, so browsers block it when you double click `index.html`. Run it through a small local server instead.

In Claude Code, just ask "run the site locally". Or in Terminal, inside this folder

```
python3 -m http.server 8000
```

then open http://localhost:8000 in your browser. Test on your phone by opening the same address with your laptop's network IP while both are on the same WiFi.

## What is in this folder

| Path | What it is |
| --- | --- |
| `index.html` | The whole site. Layout, copy, styles and the canvas animation all live here |
| `assets/sky.jpg` | The opening blue sky photo, extended with matching sky so it fills any screen |
| `assets/cloud-mask.png` | The cloud cut out of the sky photo, used for the black sky version and the squares |
| `data/ai-data-centers.js` | 77 US AI data centers from Epoch AI (Darcy's dataset) |
| `data/us-states.js` | US state shapes for the map |
| `data/source/` | Darcy's original Numbers file |
| `reference/storyboard.pdf` | Jayna's 11 frame storyboard. The site currently ends at the last frame |
| `reference/cloud-photo-original...jpg` | The untouched Pexels photo by Zhengdong Hu |
| `CLAUDE.md` | Notes Claude Code reads automatically so it follows the project's rules |

## Publish it

The simplest free option is GitHub Pages. Put this folder in a GitHub repository, then in the repository settings turn on Pages for the main branch. Claude Code can walk you through it and set it up.

## Credits

Data from Epoch AI (frontier data centers). Cloud photograph by Zhengdong Hu on Pexels. US state shapes from the folium project's public us-states GeoJSON.
