export default { async fetch(request, env) {
try { await env.DB.prepare("SELECT 1 AS ok").first(); return Response.json({status:"online",application:"Football Tournament Pro",version:"2.0",database:"connected"}); }
catch { return Response.json({status:"error",database:"connection_failed"},{status:500}); }
} };
