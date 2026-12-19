import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getCreditSummary } from '@/lib/db';
import { getDocumentBundle } from '@/lib/documents';
import DocumentWorkspace from '@/components/panel/DocumentWorkspace';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const user = await getCurrentUser();
  const { id } = await params;
  if (!user) return { title: 'Dokument' };
  const bundle = await getDocumentBundle(id, user.id);
  return { title: bundle?.doc.title || 'Dokument' };
}

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect('/logowanie?next=/panel/dokumenty');
  const { id } = await params;
  const bundle = await getDocumentBundle(id, user.id);
  if (!bundle) notFound();
  const credits = await getCreditSummary(user.id);
  return <DocumentWorkspace bundle={bundle} credits={credits} aiConfigured={Boolean(process.env.OPENAI_API_KEY)} />;
}
