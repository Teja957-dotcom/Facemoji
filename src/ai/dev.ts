import { config } from 'dotenv';
config();

import '@/ai/flows/refine-emotion-recognition.ts';
import '@/ai/flows/prompt-emoji-mapping.ts';
import '@/ai/flows/generate-emoji-sound.ts';
