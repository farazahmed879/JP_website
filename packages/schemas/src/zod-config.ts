import { z } from "zod";

// Never let Zod probe for or use eval (new Function): the site's Content-Security-Policy forbids
// it in browsers, and the payloads validated here are small, so the speed-up is not needed.
// Its own module, imported first by index.ts, so it runs before any schema is created.
z.config({ jitless: true });
