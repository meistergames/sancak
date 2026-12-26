import json,base64,glob,os,sys
json.dump({os.path.basename(f)[:-5]:'data:image/webp;base64,'+base64.b64encode(open(f,'rb').read()).decode() for f in sorted(glob.glob('out/*.webp'))},open(sys.argv[1],'w'),separators=(',',':'))
