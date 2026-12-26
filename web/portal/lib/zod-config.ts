import { config } from 'zod'

// Zod probes for `eval` to compile faster checks. The portal's content security
// policy forbids it, and every probe would be reported as a violation.
config({ jitless: true })
