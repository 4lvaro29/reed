# Prototipo de combate (Unity 6)

Scripts C# para un prototipo de combate melee estilo Sifu. **No probado en el editor**: se escribió sin Unity, así que puede requerir ajustes menores al compilar.

## Requisitos
- Unity 6 (URP) · paquete **Input System** (Project Settings > Player > Active Input Handling = *Input System Package* o *Both*) · **AI Navigation** (NavMesh).

## Montaje rápido
1. Copia `Assets/Scripts` a tu proyecto.
2. **Jugador** (tag `Player`): `CharacterController`, `Damageable`, `CombatController`, `PlayerController`, Animator. Hijos con `Hitbox` (Collider trigger + Rigidbody kinematic) en manos/pies. Arrástralos a `Hitboxes`.
3. **AttackData** (Create > Combat > Attack Data): crea 3 golpes (Punch1 -> Punch2 -> Kick) enlazados con `Next`. Asigna el primero a `First Attack`.
4. **Animator**: estados con los mismos nombres que `stateName` (`Punch1`, ...) más `Dodge`, `Block`, `Hurt` y un blend tree con el parámetro float `Speed`.
5. **Enemigo**: `NavMeshAgent`, `Damageable`, `EnemyAI`, Animator (estados `Windup`, `Hurt`, su ataque) y un `Hitbox`. Hornea un NavMesh.
6. Una escena con un objeto vacío con `AttackTokenManager` (max 2 atacantes).
7. Capas: pon jugador y enemigos en capas distintas y configura `Target Layers` de cada Hitbox.

## Estructura
- `Combat/` AttackData, Damageable (vida + postura), Hitbox, CombatController (estados, combos, buffer, esquiva, parry).
- `Player/` PlayerController (input y movimiento).
- `Enemy/` EnemyAI y AttackTokenManager.
- `Core/` HitStop y CameraShaker.
