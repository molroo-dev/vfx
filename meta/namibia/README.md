# meta/namibia — 모래언덕 모래 날림

`/namibia` 장면이 모래언덕 능선 12곳에 반복 재생하는 NixieFX 0.1.25 효과(`three-world-3d`). 바람은 +x(동쪽), 능선 방출 상자는 z 방향 9 m.

- `sand-drift`: 엷게 퍼지며 사라지는 모래 막(`veil`, 초당 22개)과 능선에서 튀어 떨어지는 알갱이(`grains`, 초당 36개). 4초 루프.

원본: handmade-assets `assets/vfx/namib-sand-drift/v001`(`author.py`로 CLI 기본 효과를 조정). `vfx check --seconds=6`: 최대 입자 89, 드로 콜 2, `issues: []`.
