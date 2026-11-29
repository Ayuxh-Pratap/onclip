import { getInitialSnapshot } from '@/data';
import { EditorShell } from '@/features/editor/EditorShell';

export default async function EditorPage() {
  const snapshot = await getInitialSnapshot();
  return <EditorShell snapshot={snapshot} />;
}
