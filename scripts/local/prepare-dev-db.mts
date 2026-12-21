import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

const migrations = new URL('../../core/apps/api/migrations/', import.meta.url);
const column = (table: string, name: string) =>
  `EXISTS (SELECT FROM information_schema.columns WHERE table_schema='public' AND table_name='${table}' AND column_name='${name}')`;
const relation = (name: string) => `to_regclass('public.${name}') IS NOT NULL`;

// This database predates the migration ledger. Check PostgreSQL catalog objects
// established by each original migration instead of guessing its version.
const upgrades = [
  ['0296_wechat_instructor_payouts.sql', relation('platform_wechat_payout_transfers')],
  ['0330_timer_live_shares.sql', relation('timer_live_shares')],
  ['0375_product_analytics_reports.sql', relation('platform_product_analytics_changes')],
  ['0377_competition_abandoned_attempt.sql', `EXISTS (
    SELECT FROM pg_constraint WHERE conrelid='public.platform_competition_attempts'::regclass
    AND conname='platform_competition_attempts_dnf_reason_check'
    AND pg_get_constraintdef(oid) LIKE '%abandoned%')`],
  ['0379_competition_late_cube_connection.sql', column('platform_competition_match_games', 'late_device_connection_b')],
  ['0380_guest_competition_push.sql', column('notification_push_devices', 'guest_countries')],
  ['0381_competition_result_verification.sql', relation('idx_competition_evidence_game')],
  ['0382_weekly_arena_review_quarantine.sql', relation('idx_weekly_arena_pending_review')],
  ['0383_competition_supervisor_pool.sql', relation('idx_competition_pool_entry_supervisor')],
  ['0386_notification_push_wakeup.sql', `EXISTS (
    SELECT FROM pg_trigger WHERE tgrelid='public.notifications'::regclass AND tgname='notification_push_insert')`],
  ['0387_teacher_profile_layout.sql', column('teacher_directory_entries', 'profile_layout')],
  ['0388_teacher_profile_mcp_tokens.sql', relation('teacher_profile_mcp_tokens')],
  ['0412_platform_timer_assignments.sql', relation('platform_timer_assignment_attempts')],
  ['0413_platform_continuity_metrics.sql', column('platform_timer_assignment_attempts', 'trace_digest')],
  ['0414_competition_base_fee.sql', column('platform_competitions', 'base_fee_minor')],
  ['0415_platform_video_publication.sql', `to_regprocedure('public.platform_publish_video_course(uuid,bigint)') IS NOT NULL`],
  ['0416_platform_timer_manual_completions.sql', relation('platform_timer_manual_completions')],
  ['0417_platform_course_distribution.sql', `EXISTS (
    SELECT FROM pg_constraint WHERE conrelid='public.platform_courses'::regclass
    AND conname='platform_courses_listed_only' AND pg_get_constraintdef(oid) NOT LIKE '%is_public%')`],
  ['0419_platform_learning_skills.sql', relation('platform_learning_skills')],
  ['0425_teaching_attendance_only.sql', `EXISTS (
    SELECT FROM pg_constraint WHERE conrelid='public.makeup_attempts'::regclass
    AND conname='makeup_attempts_billing_shape')`],
  ['0426_teaching_session_groups.sql', column('teaching_sessions', 'group_id')],
  ['0427_teaching_campus_scope.sql', relation('teaching_member_campuses')],
  ['0428_teaching_group_invites.sql', relation('teaching_group_invites')],
  ['0429_teaching_direct_booking.sql', column('teaching_sessions', 'direct_booking')],
  ['0430_student_binding_recipients.sql', relation('student_binding_recipients')],
  ['0431_teaching_smart_cube_tasks.sql', relation('teaching_smart_cube_attempts')],
  ['0432_teaching_optional_campus.sql', column('teaching_groups', 'campus_optional')],
  ['0433_teaching_task_groups.sql', relation('teaching_task_groups')],
  ['0434_teaching_report_task_groups.sql', `EXISTS (
    SELECT FROM pg_proc WHERE oid = to_regprocedure('public.teaching_can_read_report_week(uuid,bigint,uuid,date,text)')
      AND prosrc LIKE '%teaching_task_groups%')`],
] as const;

export async function prepareDevDatabase(container: string) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(container)) throw Error('Invalid local database container name.');
  const docker = (args: string[], input?: string) => execFileSync('docker', args, {
    encoding: 'utf8', input, timeout: 60000, stdio: ['pipe', 'pipe', 'inherit'],
  }).trim();
  const engine = process.env.DOCKER_HOST && !process.env.DOCKER_CONTEXT
    ? process.env.DOCKER_HOST : docker(['context', 'inspect', '--format', '{{.Endpoints.docker.Host}}']);
  if (!/^(unix|npipe):\/\//.test(engine)) throw Error('cuberoot local requires a local Docker Engine.');
  if (process.platform === 'darwin' || process.platform === 'win32') {
    const running = spawnSync('docker', ['info', '--format', '{{.ServerVersion}}'], { stdio: 'ignore', timeout: 5000 });
    if (running.status !== 0) {
      console.log('Starting Docker Desktop');
      docker(['desktop', 'start', '--timeout', '55']);
    }
  }
  const bindings = docker(['inspect', '--type', 'container', '--format', '{{json .HostConfig.PortBindings}}', container]);
  if (!Object.entries(JSON.parse(bindings) ?? {}).some(([port, hosts]) => port === '5432/tcp'
    && Array.isArray(hosts) && hosts.some(host => host.HostIp === '127.0.0.1' && host.HostPort === '5433'))) {
    throw Error(`Database container ${container} must publish 127.0.0.1:5433 to PostgreSQL port 5432.`);
  }
  if (docker(['inspect', '--format', '{{.State.Running}}', container]) !== 'true') {
    console.log(`Starting PostgreSQL container ${container}`);
    docker(['start', container]);
  }
  const args = ['exec', '-i', container, 'psql', '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', 'cuberoot_db'];
  for (let attempt = 0; ; attempt++) {
    const ready = docker(['exec', container, 'sh', '-c', 'pg_isready -q -h 127.0.0.1 -U postgres -d cuberoot_db && echo ready || true']);
    if (ready === 'ready') break;
    if (attempt === 39) throw Error('Local PostgreSQL is still starting up. Check the database container logs.');
    await delay(500);
  }

  const sql = [
    "SET LOCAL lock_timeout = '5s';",
    'SET LOCAL search_path = public;',
    'SELECT pg_advisory_xact_lock(20261207, 3001);',
    // These representative tables distinguish the established app schema from an empty PG container.
    'SELECT 1 FROM public.platform_courses, public.platform_competitions, public.battle_rooms LIMIT 0;',
    ...upgrades.flatMap(([file, applied]) => [
      `SELECT NOT (${applied}) AS needs_upgrade \\gset`,
      '\\if :needs_upgrade',
      `\\echo Applying ${file}`,
      readFileSync(new URL(file, migrations), 'utf8'),
      '\\endif',
    ]),
    readFileSync(new URL('dev-defaults.sql', import.meta.url), 'utf8'),
  ].join('\n');
  const output = docker([...args, '--single-transaction', '-f', '-'], sql);
  for (const line of output.split('\n')) if (line.startsWith('Applying ')) console.log(line);
  console.log(`Local database ready in ${container} (Platform, teaching, online competitions, multiplayer timer).`);
}

export async function prepareDevVideo(lanAddress?: string): Promise<NodeJS.ProcessEnv> {
  const container = lanAddress ? `cuberoot-local-livekit-${lanAddress.replaceAll('.', '-')}` : 'cuberoot-local-livekit';
  const image = 'livekit/livekit-server:v1.13.11';
  const run = (args: string[]) => execFileSync('docker', args, {
    encoding: 'utf8', timeout: 120000, stdio: ['ignore', 'pipe', 'inherit'],
  }).trim();
  const existing = run(['ps', '-a', '--filter', `name=^/${container}$`, '--format', '{{.Names}}']);
  if (existing) {
    if (run(['inspect', '--format', '{{index .Config.Labels "me.cuberoot.local"}}', container]) !== 'livekit') {
      throw Error(`Docker container ${container} belongs to a different setup.`);
    }
    if (run(['inspect', '--format', '{{.State.Running}}', container]) !== 'true') run(['start', container]);
  } else {
    run(['run', '-d', '--name', container, '--label', 'me.cuberoot.local=livekit',
      '-p', lanAddress ? '127.0.0.1::7880' : '127.0.0.1:7880:7880',
      '-p', `${lanAddress ?? '127.0.0.1'}:7881:7881`, '-p', `${lanAddress ?? '127.0.0.1'}:7882:7882/udp`,
      image, '--dev', '--bind', '0.0.0.0', '--node-ip', lanAddress ?? '127.0.0.1']);
  }
  const endpoint = run(['port', container, '7880/tcp']);
  if (!/^127\.0\.0\.1:\d+$/.test(endpoint)) throw Error('Local LiveKit signaling must use a loopback port.');
  for (let attempt = 0; attempt < 40; attempt++) {
    const ready = await fetch(`http://${endpoint}/`, { signal: AbortSignal.timeout(500) })
      .then(response => response.ok).catch(() => false);
    if (ready) return {
      LIVEKIT_URL: `ws://${endpoint}`, LIVEKIT_API_KEY: 'devkey', LIVEKIT_API_SECRET: 'secret',
    };
    await delay(500);
  }
  throw Error(`Local LiveKit is unavailable. Check docker logs ${container}.`);
}
