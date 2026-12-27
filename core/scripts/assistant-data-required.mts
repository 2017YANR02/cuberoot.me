// Fields required by existing projections. Paths refer to response JSON, not
// database columns. Dynamic payloads still require a runtime test.
const required: Record<string,string>={
  '/v1/group-awards/persons/:id':'coverage stale rows[].wcaId rows[].competitionId rows[].competitionName rows[].date rows[].endDate rows[].eventId rows[].group.type rows[].roundNumber rows[].place rows[].best rows[].average rows[].attempts rows[].provisional',
  '/v1/wca/teams':'members teams[].id teams[].name',
  '/v1/wca/all-results':'rows[].wcaId rows[].value rows[].rank rows[].name rows[].compId rows[].attempts total',
  '/v1/wca/person-page':'wcaId profile.person.name profile.person.wca_id profile.personal_records results comps[].id comps[].city comps[].start_date',
  '/v1/wca/historical-ranks':'rows[].name rows[].wcaId rows[].value rows[].rank country event type total',
  '/v1/wca/historical-ranks/meta':'lastImportedAt',
  '/v1/wca/scrambles':'[].event_id [].group_id [].is_extra [].round_type_id [].scramble [].scramble_num',
  '/v1/recon/list':'[].person [].personId [].event [].value [].id [].comp [].date [].optimalScramble [].videoUrl',
  '/v1/recon/favorites':'[].person [].event [].value [].comp [].date [].createdAt',
  '/v1/alg/srs':'sets daily',
  '/v1/alg/sets':'[].count [].setSlug [].puzzle',
  '/v1/forum/search':'threads[].id threads[].title threads[].snippet',
  '/v1/wiki/terms':'sections[].entries[].headZh sections[].entries[].headEn sections[].entries[].bodyZh sections[].entries[].bodyEn',
  '/v1/auth/profile':'profile.regionCode profile.cityName profile.countryIso2 profile.fullName profile.gender profile.birthDate',
  '/v1/notifications/prefs':'emailNotify',
  '/v1/notifications/unread':'count',
  '/v1/notifications':'items',
  '/v1/drive':'allowed quota.limitBytes quota.reservedBytes quota.usedBytes',
  '/v1/friends':'incoming outgoing blocked friends',
  '/v1/calendar/events':'events',
  '/v1/calendar/imports':'imports[].source imports[].eventCount imports[].createdAt imports[].undone',
  '/v1/comp/follows':'compIds',
  '/v1/quiz/mine':'questions',
  '/v1/pb/me':'profile records',
  '/v1/alg/marks':'sets',
  '/v1/feedback/mine':'items',
  '/v1/feedback/mine/unread':'count',
  '/v1/forum/mine':'threads kind size page total',
  '/v1/music/me/tracks':'tracks',
  '/v1/membership/me':'isMember membership',
  '/v1/video/meet/plans':'meetings[].start meetings[].end meetings[].title meetings[].rrule meetings[].tz meetings[].cancelled',
  '/v1/pets/mine':'[].care.bond [].id [].adoptedAt',
  '/v1/teaching/organizations':'organizations',
};
for(const [name,fields] of Object.entries({
 'person-aka':'former wcaId','person-misc':'wcaId myComps totalMet closest[].name closest[].wcaId closest[].shared closest[].iso2 recordStreak.current[].date recordStreak.current[].compId recordStreak.longest[].date recordStreak.longest[].compId distribution[].shared distribution[].cubers',
 'person-live-results':'wcaId comps results unavailable','person-rank-history':'wcaId rows granularity eventId',
 'person-best-ranks':'wcaId events','person-championship-podiums':'wcaId rows',
 'sum-of-ranks/person':'average single bestAverage bestSingle','sum-of-ranks/person-subset':'events eventsDone rank',
 'sum-of-ranks/player-best':'best name inclCancelled',
}))required['/v1/wca/'+name]=fields;
for(const [name,fields] of Object.entries({
 'country-sor':'sum rank perEventRank','medals':'rank gold silver bronze sum name wcaId','placements':'rank count name wcaId',
 'best-podiums':'rank compId compName podium sumValue compDate','records-person':'rank name wcaId score wr cr nr',
 'records-comp':'rank compId compName score wr cr nr','oldest-records':'record standingDays name wcaId eventId type value compId setDate',
 'uncrowned-kings':'rank wcaId name value','podium-missers':'rank wcaId name value','record-missers':'rank wcaId name value',
 'most-comps-person':'rank wcaId name count','most-persons-comp':'rank compId compName count',
 'most-solves-person':'rank wcaId name solve attempt','most-solves-comp':'rank compId compName solve attempt',
 'most-solves-person-comp':'rank wcaId name solve attempt compId','most-solves-person-year':'rank name wcaId solve attempt rounds',
 'top100-appearances':'rank wcaId name appearances bestValue',
}))required['/v1/wca/fun/'+name]='rows total '+fields.split(' ').map(k=>'rows[].'+k).join(' ');
const org='/v1/teaching/organizations/:orgSlug/';
required[org+'summary']='summary.organization summary.memberCount summary.studentCount';
required[org+'dashboard']='dashboard.organization dashboard.today dashboard.sessionCount dashboard.completedCount dashboard.memberCount dashboard.studentCount dashboard.groupCount';
required[org+'operations/overview']='operationsOverview.range operationsOverview.attendance operationsOverview.sessions operationsOverview.creditConsumption operationsOverview.packages operationsOverview.teacherLoad operationsOverview.training';
for(const [path,key] of Object.entries({
  'members':'members','students':'students','training/templates':'templates','training/assignments':'assignments',
  'campuses':'campuses','groups':'groups','sessions':'sessions','package-products':'packageProducts',
  'weekly-reports':'weeklyReports','audit-events':'auditEvents',
}))required[org+path]=key+' page pageSize total';

export function requiredFields(path:string){
  if(required[path])return required[path].split(' ');
  if(!path.startsWith('/v1/platform/'))return [];
  const name=path.split('/').at(-1)!;
  const keys:Record<string,string>={courses:'courses',paths:'paths','instructor-applications':'applications',
    events:'events',news:'articles',products:'products',instructors:'instructors',logs:'logs'};
  const key=path.includes('/me/')?'items':keys[name]??'items';
  return path.includes('/me/')?[key]:[key,'total','page','pageSize'];
}
