"""Run only through run.sh, against its disposable internal network."""
import base64, hashlib, hmac, json, os, re, subprocess, sys, time

def encode(data):
    return base64.urlsafe_b64encode(data).rstrip(b'=')

def token(uid):
    message = encode(b'{"alg":"HS256","typ":"JWT"}') + b'.' + encode(json.dumps(
        dict(role='authenticated', sub=uid, exp=int(time.time())+600)).encode())
    signature = hmac.digest(os.environ['PGRST_JWT_SECRET'].encode(),message,hashlib.sha256)
    return (message+b'.'+encode(signature)).decode()

def request(path, status, body=None, post=False, profile=False):
    args=['docker','exec',sys.argv[1],'wget','-Y','off','-S','-O','-']+headers
    if path=='rpc/show_trgm':
        args += ['--header','Content-Type: text/plain','--post-data','policy']
    elif post:
        args += ['--header','Content-Type: application/json','--post-data',
                 '{"batch_id":1}' if 'batch_published' in path else '{}']
    if profile:
        args += ['--header','Content-Profile: tracker_private']
    res=subprocess.run(args+['http://api:3000/'+path],capture_output=True,text=True)
    got=re.search(r'HTTP/1.1 (\d+)',res.stderr)
    if not got or int(got[1])!=status or (body is not None and json.loads(res.stdout)!=body):
        raise RuntimeError((path,status,got and got[1],res.stdout[:200]))

def points(expected):
    for rel in ['stablecoin_data_points','stablecoin_latest','stablecoin_monthly']:
        request(rel+'?select=value&order=value',200,[dict(value=v) for v in expected])

def change(old,new):
    subprocess.run(['docker','exec',sys.argv[1],'psql','-q','-U','postgres','-c',
        f"update data_import_batches set status='{new}' where status='{old}'"],check=True)

fields = ['policies.created_by','developments.reviewed_by','developments.raw_payload',
 'metrics.fetch_config','analysis_reports.created_by','stablecoin_data_points.created_by',
 'data_import_batches.status','audit_log.new_data','ingestion_jobs.source_text',
 'email_subscribers.email','user_roles.user_id','stablecoin_data_points.import_batch_id',
 'stablecoin_data_points.note','automation_sources.parser_config','stablecoin_regulatory_status.note']
roles=['anon','non-editor','editor']
def auth(i):
    uid=f'00000000-0000-0000-0000-{i:012}'
    return uid, ['--header','Authorization: Bearer '+token(uid)] if i else []
for i,label in enumerate(roles):
    uid,headers=auth(i)
    if i:
        request('test_identity',200,[dict(uid=uid,editor=i==2)])
        print(label,'JWT sub matched, is_editor =',i==2)
    points([1,4])
    request('policy_overview?select=slug',200,[dict(slug='local-control')])
    request('jurisdiction_map?select=code',200,[])
    denied=403 if i else 401
    for field in fields:
        request(field.replace('.','?select='),denied)
    request('stablecoin_data_points',denied,post=True)
    for name in ['is_editor','is_admin','batch_published']:
        request('rpc/'+name,404,post=True)
    request('rpc/show_limit',404)
    request('rpc/show_trgm',404)
    print(label,'show_limit and show_trgm RPC 404')
    request('rpc/batch_published',406,post=True,profile=True)
    print(label,'PASS points [1,4] x3; policy/map 200; 15 fields + insert',denied,'RPC 404 x3, private schema 406')
for old,new,expected in [('published','undone',[1]),('staged','published',[1,2])]:
    change(old,new)
    for i in range(3):
        uid,headers=auth(i)
        points(expected)
    print('PASS',old,'->',new,expected,'all roles x3 paths')
