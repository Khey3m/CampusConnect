"""Refresh the shared offline map from the OSM API extract in artifacts/map/cmu.osm."""
from pathlib import Path
import json,xml.etree.ElementTree as ET,datetime
root=ET.parse("artifacts/map/cmu.osm").getroot()
nodes={n.get("id"):[float(n.get("lon")),float(n.get("lat"))] for n in root.findall("node")}
codes={'159676778':'Admin','273387955':'CFES','273387956':'CA','273387958':'UCC','273387967':'Library','273388043':'CNSM','273388177':'CVM','273388403':'COE','273388519':'OSA','273388636':'Nursing','273388700':'Main Gate','819635465':'CISC','914643488':'CBM','1320581220':'CHE','1395899477':'DTO','1395899479':'CED','273388418':'Museum','273388628':'Hospital'}
items=[]
for w in root.findall("way"):
 t={a.get("k"):a.get("v") for a in w.findall("tag")}
 coords=[nodes[n.get("ref")] for n in w.findall("nd")]
 if not any(125.040<x<125.057 and 7.852<y<7.868 for x,y in coords):continue
 area=coords[0]==coords[-1]
 kind='building' if 'building' in t and area else 'trail' if t.get('highway') in ['path','footway','steps','cycleway'] else 'road' if 'highway' in t else 'water' if t.get('natural')=='water' and area else 'park' if area and (t.get('leisure') in ['pitch','park','garden'] or t.get('landuse') in ['grass','forest','meadow']) else ''
 if not kind:continue
 polygon=kind not in ['road','trail']
 prop={'kind':kind}
 id=w.get('id')
 if kind=='building' and t.get('name') and id not in ['1259332067','1259333061','276666976','384775119']:
  name=t['name'].replace('Colege of','College of')
  x,y=[round(sum(a)/len(a),7) for a in zip(*coords[:-1])]
  prop.update(name=name,code=codes.get(id,''),id=id,edited=w.get('timestamp')[:10],lat=y,lng=x)
 items.append(dict(type='Feature',geometry=dict(type='Polygon' if polygon else 'LineString',coordinates=[coords] if polygon else coords),properties=prop))
data=dict(type='FeatureCollection',features=items,source='© OpenStreetMap contributors · ODbL 1.0',retrieved=datetime.date.today().isoformat())
print(len(items),sum('name' in i['properties'] for i in items),data['retrieved'])
Path('campus-data/cmu.json').write_text(json.dumps(data,separators=(',',':')),encoding='utf-8')
