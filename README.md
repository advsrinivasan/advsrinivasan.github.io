# Advai's personal website

A Jekyll site laid out like [mhouge.dk](https://mhouge.dk/) (big "Hi, I'm …" hero with a round photo,
Thoughts, and "Wanna get in touch?"), with the navbar from [chrisg777.github.io](https://chrisg777.github.io/)
(the al-folio theme's header). Pages: **home**, **scioly**, **misc**. It follows your system's light/dark
setting, and hovering "Hi," shuffles the highlight colour, like the original.

## Put it online (GitHub Pages)

1. Create a GitHub repository, named `<your-username>.github.io` for a site at that address.
2. Push this folder to its `main` branch:
   ```bash
   git init && git add . && git commit -m "Initial site"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<repo>.git
   git push -u origin main
   ```
3. On GitHub: **Settings → Pages → Source: GitHub Actions**.
4. `.github/workflows/jekyll.yml` builds and deploys on every push to `main` (watch the **Actions** tab).
5. Set `url:` in `_config.yml` to the site's address.

**Custom domain** (if you buy one later): add a file named `CNAME` containing just the domain, set
`url: https://yourdomain.com`, add the domain under Settings → Pages, and point your DNS at GitHub Pages.

## Run it locally

Needs Ruby 3.1+ and Bundler: `bundle install`, then `bundle exec jekyll serve`, then open http://localhost:4000.

## What to fill in first

| What | Where |
| --- | --- |
| Last name | `last_name` in `_config.yml` |
| Email, LinkedIn, location | `_data/socials.yml` (empty ones stay hidden) |
| Photo | replace `assets/img/prof_pic.jpg` (it's cropped to a circle; square works best) |

## Editing

| What | Where |
| --- | --- |
| "Hi, I'm Advai" bio and the contact blurb | `_pages/home.html` |
| Thoughts (blog posts) | add `_posts/YYYY-MM-DD-title.md` (see below) |
| scioly exam table | `_data/scioly.yml` (one block per exam: season, date, competition, event, link or status) |
| misc page | `_pages/misc.md` |
| Navbar links | `nav:` in `_config.yml` |
| Colours | top of `_sass/_base.scss`: `--highlight` ("Hi,"), `--nav-active` (navbar) |

### Writing a Thought

Create `_posts/2027-01-15-my-post-title.md`:

```markdown
---
layout: post
title: "My post title"
---

Write in Markdown here.
```

It appears at the top of the Thoughts list and lives at `/thoughts/my-post-title/`.
`_posts/2026-12-19-hello-world.md` is a starter post; edit or delete it.

## Credits

Layout and icons adapted from [mhouge.dk](https://github.com/hougesen/mhouge.dk) (MIT, Mads Hougesen); navbar
from [al-folio](https://github.com/alshedivat/al-folio) (MIT, Maruan Al-Shedivat); Jekyll and GitHub Actions
setup from [Prajit Rajkumar's template](https://github.com/prajitrr/prajitrr.github.io). See `LICENSE`.
