import { createContext } from 'react';
import type { Dispatch, SetStateAction } from 'react';

type AssistantDraft = {
  draft: string;
  setDraft: (draft: string) => void;
  projectScoped: boolean;
  setProjectScoped: (scoped: boolean) => void;
  project: { id?: number; search: string };
  setProject: Dispatch<SetStateAction<{ id?: number; search: string }>>;
};

export const AssistantDraftContext = createContext<AssistantDraft | undefined>(
  undefined,
);
