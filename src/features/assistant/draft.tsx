import { useState } from 'react';
import type { ReactNode } from 'react';
import { AssistantDraftContext } from './draft-context';

export function AssistantDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState('');
  const [projectScoped, setProjectScoped] = useState(false);
  const [project, setProject] = useState<{ id?: number; search: string }>({
    search: '',
  });
  return (
    <AssistantDraftContext.Provider
      value={{
        draft,
        setDraft,
        projectScoped,
        setProjectScoped,
        project,
        setProject,
      }}
    >
      {children}
    </AssistantDraftContext.Provider>
  );
}
