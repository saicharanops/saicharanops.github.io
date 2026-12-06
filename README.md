# A. Sai Charan — DevOps portfolio

Static portfolio site. Every push to `main` builds it with `python build.py` and deploys it to GitHub Pages (see `.github/workflows/pages.yml`).

## Preview locally

```
python build.py --serve
```

Then open http://localhost:4173. Requires Python 3.8+; no other dependencies.

## Edit

- Contact details: `src/js/site.config.js`
- Page content: `src/index.html`
- Styles: `src/css/styles.css`
- Animations: `src/js/motion.js`

## Contact form
The Contact section has a project-request form that saves each request to a
Google Sheet and emails you. It stays hidden until you connect it: follow
[CONTACT-FORM-SETUP.md](CONTACT-FORM-SETUP.md) and paste the web-app URL into
`formEndpoint` in `src/js/site.config.js`.
