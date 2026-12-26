import type {TufteDocument} from '@lexical-tufte/document';
import {createContext} from 'react';

export const TufteDocumentContext = createContext<{current: TufteDocument} | null>(null);
