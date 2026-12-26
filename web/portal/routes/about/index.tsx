import { createFileRoute } from '@tanstack/react-router'

import { AboutPage } from '~/pages/about-page'

// Open to visitors: it carries the notices the license asks for.
export const Route = createFileRoute('/about/')({ component: AboutPage })
