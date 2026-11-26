# AquaMotion — Automotive Wash Experience

Static website for Sai Venkata Madhu Water Servicing Center in Giddalur. The project uses semantic HTML, Tailwind CSS, vanilla ES modules, Three.js, GSAP ScrollTrigger and Vite. Original photos stay in `images/`. Vite generates smaller WebP variants for current browsers and includes the original files in the build.

## Run locally

Use Node.js 20.19 or 22.12 and later.

```sh
npm install
npm run dev
npm run build
npm run preview
```

`npm run build` creates `dist/`. Use the Vite preview server to check the built site before publishing.

## Configuration

Copy `.env.example` to `.env.local` for local builds. Set the same variables in the hosting dashboard or build environment for deployed builds.

| Variable | Purpose |
| --- | --- |
| `SITE_URL` | Set to the verified public HTTPS URL, including any project subpath. Enables the canonical link, absolute sharing images, sitemap and sitemap link in robots.txt. |
| `BASE_PATH` | Override asset paths when necessary. The default is relative, or the path from `SITE_URL` when provided. |
| `VITE_WHATSAPP_CONFIRMED` | Set to `true` after the business confirms that +91 70958 54216 accepts WhatsApp enquiries. Visitors can always call the centre. |
| `VITE_CAR_MODEL` | Set to `false` to disable the optional 3D car. The build also checks that the model file exists. |
| `VITE_BEFORE_IMAGE` and `VITE_AFTER_IMAGE` | Filenames in `images/` for genuine, aligned photos of the same vehicle before and after one wash. The slider stays hidden until both files load. |

The booking form prepares a request for the customer to review. It checks Indian mobile numbers and dates in Asia/Kolkata time. Visitors send the request themselves through WhatsApp when enabled, or call to check availability. The site stores no booking details. The rating dialog opens the existing Google listing for customers to post their own review there.

## Deploy

| Host | Build command | Publish directory | Settings |
| --- | --- | --- | --- |
| Vercel | `npm run build` | `dist` | Import the repository as a Vite project and add the deployment variables in the dashboard. |
| Netlify | `npm run build` | `dist` | Connect the repository and set the build command, publish directory and environment variables. |
| GitHub Pages | `npm ci` then `npm run build` | `dist` | Set Pages source to GitHub Actions. Build and upload `dist` with the Pages artifact action, then deploy the artifact. For a project URL, set `BASE_PATH=/saimadhuwaterservicing/` and `SITE_URL` to the full verified Pages URL. |

Set `SITE_URL` to the live URL for each production host. Vite emits absolute sitemap entries only when a URL is set. The repository retains the supplied business website address in the contact section.

## Images and 3D

The hero opens with a business photo. Selecting **View in 3D** loads the licensed Car Concept GLB and enables drag rotation. Bike and commercial vehicle views use original photos. The water and foam effects are visual illustrations. Reduced-motion, data-saving and WebGL fallback paths retain core site functionality.

Car Concept © 2024 Darmstadt Graphics Group GmbH, with model and textures by Eric Chadwick. Distributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Source and original credits](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept). The model includes Khronos and 3D Commerce marks. [Asset credits](public/models/credits.txt).
