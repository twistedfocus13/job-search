from pathlib import Path
import os,re,json,base64,datetime as dt
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes
src=Path('.');out=Path('qa-local');out.mkdir(parents=True,exist_ok=True)
password=b'qa-fixture-only-2026'
B=lambda b:base64.b64encode(b).decode()
def sealed(o,raw=False):
 salt=os.urandom(16);iv=os.urandom(12);key=PBKDF2HMAC(algorithm=hashes.SHA256(),length=32,salt=salt,iterations=600000).derive(password)
 data=(o if raw else json.dumps(o,separators=(',',':'))).encode()
 return {'v':1,'salt':B(salt),'iv':B(iv),'iterations':600000,'data':B(AESGCM(key).encrypt(iv,data,None))}
def tag(s,id,data):
 pat=r'(<script\b[^>]*id=["\']'+id+r'["\'][^>]*>).*?(</script>)'
 return re.sub(pat,lambda m:m[1]+json.dumps(data,separators=(',',':'))+m[2],s,count=1,flags=re.S)
def fixture_page(s):
 csp='<meta http-equiv="Content-Security-Policy" content="default-src \'self\' data: blob:; script-src \'self\' \'unsafe-inline\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data: blob:; connect-src \'self\'; frame-src \'self\'; object-src \'none\'; form-action \'self\'; base-uri \'self\'">'
 return s.replace('<head>', '<head>'+csp+'<script src="qa-mock.js"></script>',1)
now=dt.datetime.now(dt.timezone.utc)
dad=[]
for i in range(36):
 d=(now-dt.timedelta(days=0 if i<28 else 6 if i<34 else 4)).isoformat()
 dad.append({'id':f'qa-dad-{i:02}', 'title':('Senior Enterprise Portfolio Management Director with a deliberately lengthy job title' if i==0 else ['Director of PMO','IT Portfolio Director','Program Leadership Director','Head of Operations Portfolio'][i%4]+f' {i}'),'company':f'Example Employer {i:02}', 'location':['Charlottesville, VA · Hybrid','United States · Remote','Richmond, VA · Hybrid'][i%3], 'url':f'https://example.invalid/jobs/dad/{i}','salary':'$150,000–$190,000','fit':['strong','good','stretch','unrated'][i%4],'family':['epmo','itpmo','pmo','other'][i%4], 'owns':'Synthetic portfolio leadership','mandate':'Synthetic decision rights', 'watch':'No actual employer data','ask':'Test question','source':'Employer careers', 'found':d,'verifiedAt':d,'postingDate':d[:10], 'isNew':i<2})
amy=[]
for i in range(18):
 d=(now-dt.timedelta(days=0 if i<14 else 6)).isoformat()
 amy.append({'id':f'qa-amy-{i:02}','title':('Technical Learning Experience Designer with a long accessibility testing title' if i==0 else ['Math Curriculum Developer','Learning Experience Designer','Training Content QA','Learning Operations Analyst'][i%4]+f' {i}'),'company':f'Fictional Learning {i:02}','url':f'https://example.invalid/jobs/amy/{i}','mode':'remote' if i%2==0 else 'hybrid','place':'United States · Remote' if i%2==0 else 'Newport News, VA · Hybrid','pay':'$70,000–$85,000','fit':['best','good','stretch','unrated'][i%4],'status':'unreviewed','added':d[:10],'verifiedAt':d,'posted':d[:10], 'notes':'','target':'','followups':[]})
dadpayload={'jobs':dad,'requestTo':'','intel':{'jobs':{},'certifications':{}},'pay':[]}
amypayload={'prefs':{'keywords':'Technical Learning Experience Developer','location':'Newport News, VA','setup':'Remote'},'jobs':amy,'sources':[],'focus':'Technical Learning Experience Developer','careerFocusVersion':1,'training':{},'quickChecked':{},'dimOlder':True}
s=src.joinpath('site-auth.js').read_text()
s=re.sub(r'const box=\{.*?\}, dbName=',lambda m:'const box='+json.dumps(sealed('job-site-access-v1',True))+', dbName=',s,count=1,flags=re.S)
out.joinpath('site-auth.js').write_text(s)
s=src.joinpath('index.html').read_text();s=tag(s,'encrypted',sealed(dadpayload));s=tag(s,'dad-relay-sealed',sealed({'url':'https://example.invalid/','key':''}));out.joinpath('index.html').write_text(fixture_page(s))
s=src.joinpath('workspace.html').read_text();s=tag(s,'amy-seed',sealed(amypayload))
# Suppress public recommendation and fallback catalogue rows in the fixture to keep all records fictional.
s=re.sub(r'const chatRecommendations=\[.*?\];', 'const chatRecommendations=[];',s,count=1,flags=re.S)
s=fixture_page(s);out.joinpath('workspace.html').write_text(s)
out.joinpath('career-fit.html').write_text(fixture_page(src.joinpath('career-fit.html').read_text()))
out.joinpath('last-pull.json').write_text(json.dumps({'completedAt':now.isoformat()}))
print('prepared local-only synthetic unlock, 36 Dad and 18 Amy test jobs')
# A separate large synthetic fixture exercises storage and dense map paging.
large=dict(amypayload)
large['jobs']=[]
for i in range(65):
 j=dict(amy[i%len(amy)])
 d=(now-dt.timedelta(days=0 if i<53 else 6)).isoformat()
 j.update(id=f'qa-large-{i:03}',title=f'Fixture large job {i:03}',company=f'Fictional Employer {i:03}',url=f'https://example.invalid/job/{i}',added=d[:10],verifiedAt=d,posted=d[:10],notes='x'*3080)
 large['jobs'].append(j)
out.joinpath('workspace-large.html').write_text(tag(s,'amy-seed',sealed(large)))
for f in (Path(__file__).parent).glob('*.txt'):
 out.joinpath(f.name[:-4]).write_text(f.read_text())
print('Serve qa-local only through localhost, then open jobqa.html, failures.html, extra.html and map-tests.html.')
