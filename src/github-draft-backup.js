import {backupLimit} from './encrypted-backup.js';

export const backupFileName = 'cv-studio-backup.json';

export async function githubDraftBackup({repository,token,snapshot}) {
  if (!/^[\w-]+\/[\w.-]+$/.test(repository) || /\/\.{1,2}$/.test(repository)) {
    throw new Error('Enter the private repository as owner/repository.');
  }
  if (!token.startsWith('github_pat_')) throw new Error('Enter a fine-grained GitHub token.');
  const repoUrl = `https://api.github.com/repos/${repository}`;
  const fileUrl = `${repoUrl}/contents/${backupFileName}`;
  const request = (url,accept,options={}) => fetch(url,{
    cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(60000),...options,
    headers:{Accept:accept,Authorization:`Bearer ${token}`,...options.headers},
  });
  const json = 'application/vnd.github+json';
  const metadata = await request(repoUrl,json);
  if (!metadata.ok) throw new Error(`Could not access the repository (GitHub ${metadata.status}). Check the token and repository name.`);
  if ((await metadata.json()).private !== true) throw new Error('Choose a private repository.');

  const previous = await request(fileUrl,'application/vnd.github.object+json');
  if (!previous.ok && (snapshot === undefined || previous.status !== 404)) {
    throw new Error(`Could not find the backup (GitHub ${previous.status}). Check the token’s Contents permissions.`);
  }
  const file = previous.ok ? await previous.json() : null;
  if (file && (file.type !== 'file' || !/^[a-f0-9]{40}$/.test(file.sha))) throw new Error('The GitHub backup path is not a regular file.');
  if (snapshot === undefined) {
    if (file.size > backupLimit) throw new Error('Backup is too large.');
    // Read the exact revision whose size was checked, even if a save races the restore.
    const raw = await request(`${repoUrl}/git/blobs/${file.sha}`,'application/vnd.github.raw+json');
    if (!raw.ok) throw new Error(`Could not download the backup (GitHub ${raw.status}).`);
    const blob = await raw.blob();
    if (blob.size > backupLimit) throw new Error('Backup is too large.');
    return blob.text();
  }

  const bytes = new TextEncoder().encode(JSON.stringify(snapshot));
  if (bytes.length > backupLimit) throw new Error('Backup is too large.');
  let binary = '';
  for (let offset=0;offset<bytes.length;offset+=8192) binary += String.fromCharCode(...bytes.subarray(offset,offset+8192));
  const result = await request(fileUrl,json,{
    method:'PUT',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({message:'Save CV Studio backup',content:btoa(binary),sha:file?.sha}),
  });
  if (result.status === 409 || result.status === 422) throw new Error('GitHub rejected the update. Restore the current backup or check repository permissions before retrying.');
  if (!result.ok) throw new Error(`Could not save your backup (GitHub ${result.status}). Check the token’s Contents permissions.`);
}
