#!/usr/bin/env python3
"""Generate fixed public welcome audio locally. Never put an API key in Vite env."""
import base64, getpass, json, os, pathlib, sys, urllib.request, urllib.error, wave, io
root=pathlib.Path(__file__).resolve().parents[1]
key=os.environ.get('SARVAM_API_KEY') or getpass.getpass('Sarvam API key (hidden): ')
if not key.strip(): raise SystemExit('No key supplied.')
speaker=input('Existing Sarvam male speaker ID [shubh]: ').strip() or 'shubh'
lines=['Hello! Welcome to आचारा, your voice-first study companion.', 'Explore science in three dimensions, learn in your own language, and build better study habits.', 'Ready to begin? Sign in to get started with आचारा!']
clips=[]
for i,line in enumerate(lines):
 data=json.dumps({'text':line,'language_code':'en-IN','speaker':speaker,'model':'bulbul:v3','output_audio_codec':'wav'}).encode()
 request=urllib.request.Request('https://api.sarvam.ai/text-to-speech',data=data,headers={'api-subscription-key':key,'Content-Type':'application/json'},method='POST')
 try:
  with urllib.request.urlopen(request,timeout=45) as res: result=json.load(res)
  clip=base64.b64decode(result['audios'][0],validate=True)
  with wave.open(io.BytesIO(clip)) as w:
   if w.getnframes()<100:raise ValueError('Empty audio')
  clips.append(clip)
 except (urllib.error.URLError,ValueError,KeyError,IndexError,wave.Error) as e:
  raise SystemExit('Could not generate clip '+str(i+1)+': '+str(e)+'; existing audio unchanged.')
 print('Generated clip',i+1)
out=root/'public/welcome';out.mkdir(parents=True,exist_ok=True)
for i,clip in enumerate(clips): (out/f'sarvam-{i}.wav').write_bytes(clip)
print('Sarvam clips saved. Play the welcome to verify the name pronunciation.')
