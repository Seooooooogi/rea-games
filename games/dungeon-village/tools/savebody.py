#!/usr/bin/env python3
"""Read-only DV capture audit. Usage: python3 tools/savebody.py ROOT NEW_DUMP_DIR"""
from collections import Counter
from pathlib import Path
import subprocess, sys, json

KEY = bytes.fromhex('2cd2be3301001001')

def xor(data, key=KEY):
    return bytes(b ^ key[i % 8] for i, b in enumerate(data))

def table(poly, even=False):
    out = []
    for x in range(256):
        for _ in range(8):
            x = (x >> 1) ^ (poly if (x & 1) != even else 0)
        out.append(x)
    return out

DV = table(0xedb88320, True)

def crc(data, t=DV, start=0xffffffff, final=0xffffffff):
    c = start
    for b in data:
        c = (c >> 8) ^ t[(c ^ b) & 255]
    return c ^ final

def u(d, i):
    return int.from_bytes(d[i:i+4], 'big')

def field(d, i):
    end = i + 4 + u(d, i)
    assert end <= len(d)
    return d[i+4:end], end

def valid(d):
    return len(d) >= 8 and int.from_bytes(d[:8], 'big') == crc(d[8:])

def mode(r, width):
    result = bytearray()
    for i in range(0, len(r), width):
        region = r[i:i+width]
        if len(region) < 8:
            result.extend(xor(region))
            continue
        key = Counter(region[j:j+8] for j in range(0,len(region)-7,8)).most_common(1)[0][0]
        result.extend(xor(region,key))
    return bytes(result)

def sweep(raw):
    # Intersect (algorithm, input, interval, target encoding/location) across captures.
    hits = set()
    for source, d in [('raw',raw), ('xor',xor(raw))]:
        for bits, poly, even in [(16,0xa001,False),(16,0x8408,False),(32,0xedb88320,False),(32,0x82f63b78,False),(32,0xedb88320,True)]:
            t, mask, size = table(poly,even), (1<<bits)-1, bits//8
            for a in (0,8,16,25,33):
                for trim in (0,8):
                    for init in (0,mask):
                        value = crc(d[a:len(d)-trim], t, init, 0)
                        for final in (0,mask):
                            for endian in ('little','big'):
                                tag = (value ^ final).to_bytes(size,endian)
                                for i in [*range(33-size+1),*range(-8,1-size)]:
                                    if d[i:i+size or None] == tag:
                                        hits.add((source,bits,hex(poly),even,a,trim,init,final,endian,i))
    return hits

def main(root, dest):
    dest.mkdir(parents=True,exist_ok=False)
    dirs = ['dv7/before','dv7','r40disk/before','r40disk/saved','r40disk/loaded']
    names = {'r40disk/saved':'별빛두레마을', **{f'r45/{i}/data':'가나다라마바사아자차'[:i] for i in (2,3,8,9,10)}}
    data, stats, seen = {}, Counter(), set()
    for folder in dirs + list(names)[1:]:
        for path in sorted((root/folder).glob('000[012]')):
            raw = path.read_bytes()
            if not raw:
                continue
            d = xor(raw)
            key = folder+'/'+path.name
            data[key] = d
            output = dest/key
            output.parent.mkdir(parents=True,exist_ok=True)
            output.write_bytes(d)
            assert xor(d) == raw and valid(d), key
            assert not valid(d[:-1]+bytes([d[-1]^1]))
            seen.add(raw)
            stats['fixed',path.name] += 1
            for width in (256,1024,32768):
                stats[width,path.name] += valid(mode(raw,width))
            assert (u(d,8),u(d,12)) == (5,0)
            if path.name == '0000':
                i, strings = 144, []
                for _ in range(u(d,140)):
                    s,i = field(d,i)
                    strings.append(s.decode())
                assert len(strings)==12 and len(d)-i==24
                print(key,len(d),'tail',i,repr(strings[3:6]))
            else:
                name,end = field(d,1092)
                print(key,len(d),u(d,1064),repr(name.decode()),end)
    print('files',len(data),'unique',len(seen),stats)
    print('common CRC',set.intersection(*(sweep((root/p).read_bytes()) for p in ('dv7/0000','dv7/0001','r40disk/saved/0000','r40disk/saved/0002'))))
    js = '''import {serializeSave,parseSave} from './logic.mjs';
    const rows = JSON.parse(process.argv[1]).map(([villageName,money,hex])=>{
      const s=serializeSave({villageName,money});
      return [s.recs.map(r=>r.type),parseSave(s).villageName===villageName,parseSave(Buffer.from(hex,'hex')).__bad];
    });console.log(JSON.stringify(rows))'''
    for folder,name in names.items():
        meta,town = (data[folder+'/'+n] for n in ('0000','0002'))
        for d,pos in ((meta,206),(town,1092)):
            v,end = field(d,pos)
            assert v == name.encode()+b'\x08'
            if pos==206:
                assert int(field(d,field(d,end)[1])[0])==u(town,1064)
        assert u(town,1064)==5000
    # Keep each invocation below OS argument limits.
    scores=Counter()
    for (folder,name) in names.items():
        for n in ('0000','0001','0002'):
            d=data[folder+'/'+n]
            args=[name if n!='0001' else field(d,1092)[0].decode(),u(data[folder+'/0002'],1064) if n=='0000' else u(d,1064),d.hex()]
            (types,back,bad),=json.loads(subprocess.check_output(['node','--input-type=module','-e',js,json.dumps([args])],cwd=Path(__file__).resolve().parents[1]/'ports/web'))
            actual=list(d[3:8*len(types):8]); hits=[int(a==b) for a,b in zip(actual,types,strict=True)]
            print(folder,n,bytes(actual).hex(),hits,'name roundtrip',back,'buffer rejected',bad)
            assert bytes(types) not in d and all(bytes(types) not in d[i::8] for i in range(8))
            scores['tags']+=sum(hits); scores['tested']+=len(types); scores['rejected']+=bad
            if n=='0002': scores['name roundtrip']+=back
    assert scores['name roundtrip']==len(names) and scores['tags']==0
    print(scores)

if __name__=='__main__':
    main(*map(Path,sys.argv[1:]))
