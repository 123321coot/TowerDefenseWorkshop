"""Compile the original ZIP tables into a compact lossless JSON resource for Creator.
Run python tools/pack_tables.py after changing allconfig.bin.
"""
import json
from pathlib import Path
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
folder = root / "assets/resources/dataconfig"
packed = {}
original = {}
with ZipFile(folder / "allconfig.bin") as archive:
    for name in json.loads(archive.read("fileList.json"))["fileList"]:
        src = original[name] = json.loads(archive.read(name + ".json"))
        assert isinstance(src, dict)
        schemas, rows = [], []
        for key, value in src.items():
            cols = list(value)
            if cols not in schemas:
                schemas.append(cols)
            rows.append([key, schemas.index(cols), *value.values()])
        packed[name] = [schemas, rows]
data = json.dumps(packed, ensure_ascii=False, separators=(",",":")).encode()
for name,(schemas,rows) in json.loads(data).items():
    decoded = {key:dict(zip(schemas[idx],values)) for key,idx,*values in rows}
    assert decoded == original[name], name
print("Verified", len(packed), "tables,", sum(map(len,original.values())), "rows,", len(data), "bytes")
(folder / "tables.json").write_bytes(data)
