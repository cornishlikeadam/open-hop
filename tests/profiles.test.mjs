import test from 'node:test';
import assert from 'node:assert/strict';
import { createAppServer } from '../server/index.mjs';

async function startServer() {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

function cookieHeader(setCookies = []) {
  return setCookies.map((c) => c.split(';')[0]).join('; ');
}

test('Tabbed Profile Studio: curated libraries, public/friends/private privacy, friends unlock & dynamic live activity', async () => {
  const { server, baseUrl } = await startServer();
  try {
    // 1. Public anonymous viewer sees Maya's public library, NOT her friends-only library (sees locked stub instead)
    const anonRes = await fetch(`${baseUrl}/api/profiles/maya`);
    assert.equal(anonRes.status, 200);
    const anonData = await anonRes.json();
    assert.equal(anonData.profile.relationship, 'public');
    assert.ok(anonData.profile.libraries.every((l) => l.visibility === 'public'));
    assert.ok(anonData.profile.lockedLibraries.length >= 1);
    assert.equal(anonData.profile.lockedLibraries[0].visibility, 'friends');
    assert.equal(anonData.profile.lockedLibraries[0].items, undefined);

    // 2. Anonymous viewer cannot see Devon's Friends-Only live activity
    const devonAnon = await (await fetch(`${baseUrl}/api/profiles/devon`)).json();
    assert.equal(devonAnon.profile.currentActivity, null);
    assert.equal(devonAnon.profile.activityLocked, true);

    // 3. Sign in as @nova
    const sessInit = await fetch(`${baseUrl}/api/session`);
    const initCookies = sessInit.headers.getSetCookie();
    const { csrfToken } = await sessInit.json();

    const signInRes = await fetch(`${baseUrl}/api/session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
        Cookie: cookieHeader(initCookies),
      },
      body: JSON.stringify({ handle: 'nova', displayName: 'Nova', role: 'Founder' }),
    });
    assert.equal(signInRes.status, 200);
    const allCookies = [...initCookies, ...signInRes.headers.getSetCookie()];
    const authHeaders = {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
      Cookie: cookieHeader(allCookies),
    };

    // 4. Create a Friends-Only library and add an item
    const createLib = await fetch(`${baseUrl}/api/profiles/me/libraries`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: 'Secret Launch Research',
        description: 'Only for close friends',
        category: 'Research',
        visibility: 'friends',
      }),
    });
    assert.equal(createLib.status, 201);
    const { library } = await createLib.json();
    assert.equal(library.visibility, 'friends');

    const patchLib = await fetch(`${baseUrl}/api/profiles/me/libraries/${library.id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({
        addItem: { kind: 'youtube', title: 'Founder Talk', url: 'https://youtube.com/watch?v=jfKfPfyJRdk' },
      }),
    });
    assert.equal(patchLib.status, 200);
    const patched = await patchLib.json();
    assert.equal(patched.library.items.length, 1);

    // 5. Owner audience preview (?as=public) hides Friends-Only library behind lockedLibraries
    const previewPub = await (
      await fetch(`${baseUrl}/api/profiles/nova?as=public`, { headers: { Cookie: cookieHeader(allCookies) } })
    ).json();
    assert.equal(previewPub.profile.effectiveAudience, 'public');
    assert.ok(previewPub.profile.lockedLibraries.some((l) => l.id === library.id));

    // 6. Add @aria as a friend -> unlocks Aria's Friends-Only library immediately
    const addFriend = await fetch(`${baseUrl}/api/profiles/me/friends`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ handle: 'aria', action: 'add' }),
    });
    assert.equal(addFriend.status, 200);
    const { targetProfile } = await addFriend.json();
    assert.equal(targetProfile.relationship, 'friend');
    assert.ok(targetProfile.libraries.some((l) => l.visibility === 'friends'));
    assert.equal(targetProfile.lockedLibraries.length, 0);

    // 7. Update dynamic live activity & set activity visibility to 'friends'
    const actRes = await fetch(`${baseUrl}/api/profiles/me/activity`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        activityVisibility: 'friends',
        currentActivity: { kind: 'watching', label: 'Watching · Lo-Fi Study', detail: 'Tab 1' },
      }),
    });
    assert.equal(actRes.status, 200);
    const actData = await actRes.json();
    assert.equal(actData.profile.activityVisibility, 'friends');
    assert.equal(actData.profile.currentActivity.label, 'Watching · Lo-Fi Study');

    // Public viewer now sees nova's activity as locked
    const novaPublic = await (await fetch(`${baseUrl}/api/profiles/nova`)).json();
    assert.equal(novaPublic.profile.currentActivity, null);
    assert.equal(novaPublic.profile.activityLocked, true);
  } finally {
    server.close();
  }
});
