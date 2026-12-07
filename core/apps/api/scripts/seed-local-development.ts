import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

if (process.env.CUBEROOT_LOCAL_DB !== '1' || process.env.NODE_ENV !== 'development'
  || process.env.DB_HOST !== '127.0.0.1' || process.env.DB_PORT !== '5433'
  || process.env.DB_NAME !== 'cuberoot_db' || process.env.DB_USER !== 'postgres') {
  throw Error('Local development fixture requires the isolated CubeRoot development database.');
}
const { sql } = await import('../src/db/connection.js');
const { hashPassword, loginWithIdentity, verifyPassword } = await import('../src/utils/account.js');
const dataDirectory = new URL('../../../../.local-data/local-dev/', import.meta.url);
const credentialFile = new URL('accounts.json', dataDirectory);
const password = 'password';
const accountGroups = [
  { prefix: 'admin', name: '本地管理员', role: 'admin', previousLogin: 'admin@cuberoot.test' },
  { prefix: 'user', name: '本地参赛选手', role: 'player', previousLogin: 'player@cuberoot.test' },
  { prefix: 'teacher', name: '本地讲师', role: 'teacher' },
] as const;
const accounts = accountGroups.flatMap(group => Array.from({ length: 5 }, (_, index) => {
  const number = index + 1;
  const username = `${group.prefix}${number}`;
  return {
    username,
    name: number === 1 ? group.name : `${group.name} ${number}`,
    email: `${username}@cuberoot.test`,
    role: group.role,
    previousLogin: number === 1 && 'previousLogin' in group ? group.previousLogin : undefined,
  };
}));

await mkdir(dataDirectory, { recursive: true, mode: 0o700 });
const digest = (label: string) => createHash('sha256').update(label).digest();

try {
  await sql.begin(async tx => {
    await tx`SELECT pg_advisory_xact_lock(20261207, 3001)`;
    let adminId = 0;
    for (const account of accounts) {
      if (account.previousLogin) {
        // Keep the same user ID and its existing organization, courses and registrations.
        await tx`UPDATE auth_identities SET provider_uid=${account.email}
          WHERE provider='email' AND provider_uid=${account.previousLogin}`;
      }
      const { user, isNew } = await loginWithIdentity('email', account.email, { name: account.name }, undefined, { transaction: tx });
      const isAdmin = account.role === 'admin';
      if (isNew) {
        await tx`UPDATE app_users SET full_name=${account.name}, birth_date='2000-01-01',
          gender='undisclosed', country_iso2='CN', region_code='ZJ', city_name='杭州',
          home_onboarding_seen=TRUE, show_in_member_list=FALSE WHERE id=${user.id}`;
      }
      const [row] = await tx<{ password_hash: string | null }[]>`SELECT password_hash FROM app_users WHERE id=${user.id} FOR UPDATE`;
      if (!row?.password_hash || !await verifyPassword(password, row.password_hash)) {
        const hash = await hashPassword(password);
        await tx`UPDATE app_users SET password_hash=${hash}, password_updated_at=NOW() WHERE id=${user.id}`;
      }
      if (user.is_admin !== isAdmin) await tx`UPDATE app_users SET is_admin=${isAdmin} WHERE id=${user.id}`;
      const demoCourseOwner = account.username === 'admin1';
      if (demoCourseOwner) adminId = user.id;
      if (demoCourseOwner || account.role === 'teacher') {
        const profileName = demoCourseOwner ? '本地示范讲师' : account.name;
        const profileNameEn = demoCourseOwner ? 'Local demo instructor' : `Local instructor (${account.username})`;
        await tx`WITH local_profile AS (
          INSERT INTO teacher_directory_entries
            (kind, name_zh, name_en, description_zh, description_en, teaching_mode, is_visible, owner_key, owner_name)
          SELECT 'teacher', ${profileName}, ${profileNameEn},
            ${demoCourseOwner ? '用于本地讲师主页和课程联调。' : ''},
            ${demoCourseOwner ? 'Example profile for local course and instructor development.' : ''},
            'online', ${demoCourseOwner}, ${`u${user.id}`}, ${account.name}
          WHERE NOT EXISTS (SELECT FROM platform_instructors WHERE user_id=${user.id})
          RETURNING id
        )
        INSERT INTO platform_instructors (user_id, teacher_entry_id, display_name_snapshot)
        SELECT ${user.id}, id, ${profileName} FROM local_profile`;
      }
    }

    await tx`WITH local_org AS (
      INSERT INTO organizations (slug, name, created_by_user_id, competition_organizer_approved_at)
      VALUES ('cuberoot-local-dev', 'CubeRoot 本地测试机构', ${adminId}, NOW())
      ON CONFLICT (slug) DO NOTHING RETURNING id
    )
    INSERT INTO organization_members (organization_id, user_id, role, joined_at)
    SELECT id, ${adminId}, 'owner', NOW() FROM local_org`;

    const [course] = await tx<{ id: string }[]>`INSERT INTO platform_courses
      (slug, status, current_revision, enrollment_mode, published_at, created_by_user_id)
      VALUES ('cuberoot-local-dev-course', 'published', 1, 'free', NOW(), ${adminId})
      ON CONFLICT (slug) DO NOTHING RETURNING id`;
    if (!course) return;
    await tx`INSERT INTO platform_course_owners (course_id, instructor_id, role, revenue_share_bps, created_by_user_id)
      SELECT ${course.id}, id, 'owner', 10000, ${adminId} FROM platform_instructors WHERE user_id=${adminId}`;
    await tx`INSERT INTO platform_course_revisions
      (course_id, revision, title_zh, title_en, summary_zh, summary_en, status, published_at, content_hash)
      VALUES (${course.id}, 1, '本地示范课程', 'Local demo course', '用于本地课程和学员流程验证。',
        'An example course for testing the learner flow locally.', 'published', NOW(), ${digest('cuberoot-local-dev-course')})`;
    const [lesson] = await tx<{ id: string }[]>`INSERT INTO platform_lessons
      (course_id, slug, ordinal, status, access_scope, lesson_type, current_revision)
      VALUES (${course.id}, 'introduction', 1, 'published', 'public', 'introduction', 1) RETURNING id`;
    await tx`INSERT INTO platform_lesson_revisions
      (lesson_id, revision, title_zh, title_en, status, published_at, content_hash)
      VALUES (${lesson.id}, 1, '本地示范课时', 'Local demo lesson', 'published', NOW(), ${digest('cuberoot-local-dev-lesson')})`;
  });
  const credentials = accounts.map(({ username, email, role }) => ({ username, email, role, password }));
  await writeFile(credentialFile, JSON.stringify(credentials, null, 2) + '\n', { mode: 0o600 });
  console.log(`Local test accounts: ${fileURLToPath(credentialFile)}`);
} finally {
  await sql.end();
}
