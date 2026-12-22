/** Only the registered WeChat SDK callback may open the installed app. */
export function GET() {
  const appID = 'R25HL7AXXK.me.cuberoot.app';
  return Response.json({
    applinks: { apps: [], details: [{ appID, paths: ['/auth/wechat/ios/*'] }] },
    webcredentials: { apps: [appID] },
  }, { headers: { 'Cache-Control': 'public, max-age=3600' } });
}
