import { z } from 'zod';

// Zod would otherwise try `eval`, which the content security policy forbids. It decides
// while schemas are being created, so this module has to be imported before any of them.
z.config({ jitless: true });
