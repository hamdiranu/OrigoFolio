<div align="center">
  <h1 align="center">Hamdi Ranuharja — Portfolio</h1>

  <div>
    <img src="https://img.shields.io/badge/-React_19-black?style=for-the-badge&logo=react&logoColor=white" />
    <img src="https://img.shields.io/badge/-TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
    <img src="https://img.shields.io/badge/-Three.js-black?style=for-the-badge&logo=three.js&logoColor=white" />
    <img src="https://img.shields.io/badge/-GSAP-88CE02?style=for-the-badge&logo=greensock&logoColor=white" />
    <img src="https://img.shields.io/badge/-Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" />
  </div>

  <p align="center">
    An interactive 3D portfolio site for a front-end engineer with 5+ years of
    experience building React, Vue, and Next.js applications.
  </p>
</div>

## 📋 Table of Contents

1. 🤖 [Introduction](#introduction)
2. ⚙️ [Tech Stack](#tech-stack)
3. 🔋 [Features](#features)
4. 🗂️ [Project Structure](#structure)
5. 🤸 [Quick Start](#quick-start)

## <a name="introduction">🤖 Introduction</a>

A personal portfolio site presenting my experience, the products I've shipped,
and the stack I work in. It pairs a conventional content layout with an animated
3D backdrop drawn with Three.js, and scroll-driven motion via GSAP.

Sections: Hero, Work, Experience, Skills, Education, and Contact.

## <a name="tech-stack">⚙️ Tech Stack</a>

- React 19 + TypeScript
- Vite
- Three.js
- GSAP (with ScrollTrigger)
- Tailwind CSS
- EmailJS (contact form)

## <a name="features">🔋 Features</a>

👉 Scroll-driven 3D night temple as the page backdrop

👉 Skills ring that lights up tool by tool, and logos in orbit on phones

👉 GSAP-powered scroll and timeline animations

👉 Viewport-aware rendering — sections load as you reach them, and animations pause off-screen

👉 Responsive layout built with Tailwind CSS

👉 Working contact form backed by EmailJS

## <a name="structure">🗂️ Project Structure</a>

```
public/
  images/png/     raster imagery
  images/svg/     icons
  images/tools/   tool logos for the skills section
  models/         .glb 3D models
netlify/
  functions/      server code: the chat's answers
src/
  components/     shared UI + three.js scenes
  constants/      all site content (copy, experience, education, links)
  sections/       page sections
  types/          shared TypeScript types
tests/            unit tests, laid out like src/
```

Site copy and data live in `src/constants/index.ts` — that's the single place to
edit content.

## <a name="quick-start">🤸 Quick Start</a>

**Prerequisites:** [Git](https://git-scm.com/), [Node.js](https://nodejs.org/en), npm

**Install**

```bash
npm install
```

**Set up environment variables**

Create a `.env.local` file in the project root (git ignores it):

```env
VITE_APP_EMAILJS_SERVICE_ID=
VITE_APP_EMAILJS_TEMPLATE_ID=
VITE_APP_EMAILJS_PUBLIC_KEY=

ANTHROPIC_API_KEY=
```

The first three are your **[EmailJS](https://www.emailjs.com/)** credentials, for the message form.

The last one is for the "Ask AI about me" chat, which Claude answers through
`netlify/functions/ask.mts`. Create a key in the
**[Claude Console](https://platform.claude.com/)**, and set a monthly spend limit there.
Don't add a `VITE_` prefix to it: anything with that prefix is published with the site.

When deploying to Netlify, add the same variables under the site's environment variables.

**Run**

```bash
npm run dev      # start the dev server
npm run build    # typecheck + production build
npm run lint     # lint
```

**Test**

```bash
npm test                # run the unit tests
npm run test:watch      # rerun them as files change
npm run test:coverage   # also measure coverage; fails below 90%
```

The tests never send an email or call Claude, and don't need the keys above.

Open [http://localhost:3000](http://localhost:3000/) to view the site.
