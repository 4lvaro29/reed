using Game.Core;
using UnityEngine;

namespace Game.Combat
{
    public enum CombatState { Idle, Attacking, Dodging, Blocking, Staggered }

    /// <summary>
    /// Máquina de estados de combate del jugador: combos con input buffer,
    /// esquiva con i-frames, bloqueo/parry y reacción a postura rota.
    /// El Animator solo reproduce clips; la lógica vive aquí.
    /// </summary>
    [RequireComponent(typeof(Damageable))]
    public class CombatController : MonoBehaviour
    {
        [Header("Referencias")]
        public Animator animator;
        public Hitbox[] hitboxes;                 // manos/pies/arma
        public AttackData firstAttack;
        public string dodgeState = "Dodge";
        public string blockState = "Block";
        public string hurtState = "Hurt";

        [Header("Ajustes")]
        public float inputBufferSeconds = 0.25f;
        public float dodgeDuration = 0.45f;
        public float dodgeIFrames = 0.3f;
        public float dodgeSpeed = 6f;
        public float parryWindow = 0.15f;         // bloqueo justo al inicio = parry
        public float blockPostureMultiplier = 0.4f;

        public CombatState State { get; private set; } = CombatState.Idle;
        public Damageable Damageable { get; private set; }

        AttackData _current;
        float _stateStart;
        float _bufferedAttackTime = -99f;
        bool _bufferedDodge;
        bool _holdingBlock;
        float _blockStart;
        Vector3 _dodgeDir;

        void Awake()
        {
            Damageable = GetComponent<Damageable>();
            Damageable.hitFilter = FilterIncoming;
            Damageable.Staggered += () => EnterStagger();
            foreach (var h in hitboxes) h.OnHitLanded += OnHitLanded;
        }

        // ---------- Input (llamado por PlayerController) ----------
        public void PressAttack() => _bufferedAttackTime = Time.time;
        public void PressDodge(Vector3 dir) { _bufferedDodge = true; _dodgeDir = dir; _bufferedAttackTime = -99f; }
        public void SetBlock(bool held)
        {
            if (held && !_holdingBlock) _blockStart = Time.time;
            _holdingBlock = held;
        }

        // ---------- Loop ----------
        void Update()
        {
            if (Damageable.IsDead) return;
            float elapsed = Time.time - _stateStart;

            switch (State)
            {
                case CombatState.Idle: TickIdle(); break;
                case CombatState.Attacking: TickAttack(); break;
                case CombatState.Dodging:
                    transform.position += _dodgeDir * (dodgeSpeed * Time.deltaTime);
                    if (elapsed >= dodgeDuration) Enter(CombatState.Idle);
                    break;
                case CombatState.Blocking:
                    if (!_holdingBlock) Enter(CombatState.Idle);
                    break;
                case CombatState.Staggered:
                    if (!Damageable.IsStaggered) Enter(CombatState.Idle);
                    break;
            }
        }

        void TickIdle()
        {
            if (_bufferedDodge) { StartDodge(); return; }
            if (_holdingBlock) { StartBlock(); return; }
            if (Time.time - _bufferedAttackTime <= inputBufferSeconds) StartAttack(firstAttack);
        }

        void TickAttack()
        {
            var info = animator.GetCurrentAnimatorStateInfo(0);
            // Aseguramos que leemos el estado correcto (evita leer el de la transición previa)
            if (!info.IsName(_current.stateName)) return;
            float t = info.normalizedTime;

            bool active = t >= _current.activeStart && t <= _current.activeEnd;
            SetHitboxes(active);

            if (_bufferedDodge && t >= _current.comboOpen) { StartDodge(); return; }

            if (t >= _current.comboOpen && _current.next != null &&
                Time.time - _bufferedAttackTime <= inputBufferSeconds)
            {
                StartAttack(_current.next);
                return;
            }

            if (t >= _current.recoveryEnd) Enter(CombatState.Idle);
        }

        // ---------- Acciones ----------
        void StartAttack(AttackData a)
        {
            _current = a;
            _bufferedAttackTime = -99f;
            Enter(CombatState.Attacking);
            animator.CrossFadeInFixedTime(a.stateName, a.crossFade);
        }

        void StartDodge()
        {
            _bufferedDodge = false;
            if (_dodgeDir.sqrMagnitude < 0.01f) _dodgeDir = -transform.forward;
            Enter(CombatState.Dodging);
            animator.CrossFadeInFixedTime(dodgeState, 0.05f);
        }

        void StartBlock()
        {
            Enter(CombatState.Blocking);
            animator.CrossFadeInFixedTime(blockState, 0.05f);
        }

        void EnterStagger()
        {
            Enter(CombatState.Staggered);
            animator.CrossFadeInFixedTime(hurtState, 0.05f);
        }

        void Enter(CombatState s)
        {
            if (State == CombatState.Attacking && s != CombatState.Attacking) SetHitboxes(false);
            State = s;
            _stateStart = Time.time;
        }

        // ---------- Hitboxes ----------
        bool _hitboxesOn;
        void SetHitboxes(bool on)
        {
            if (on == _hitboxesOn) return;
            _hitboxesOn = on;
            foreach (var h in hitboxes) { if (on) h.Begin(_current, gameObject); else h.End(); }
        }

        void OnHitLanded(Damageable target, HitInfo info)
        {
            HitStop.Do(_current.hitStopSeconds);
            CameraShaker.Shake(_current.cameraShake);
        }

        // ---------- Defensa ----------
        HitInfo FilterIncoming(HitInfo hit)
        {
            // I-frames de esquiva
            if (State == CombatState.Dodging && Time.time - _stateStart <= dodgeIFrames)
            { hit.damage = 0; hit.postureDamage = 0; return hit; }

            if (State == CombatState.Blocking)
            {
                bool parry = Time.time - _blockStart <= parryWindow;
                if (parry)
                {
                    hit.damage = 0; hit.postureDamage = 0;
                    if (hit.attacker && hit.attacker.TryGetComponent(out Damageable atk))
                        atk.TakeHit(new HitInfo { attacker = gameObject, postureDamage = 25f, direction = -hit.direction });
                    HitStop.Do(0.08f);
                }
                else
                {
                    hit.damage *= 0.2f;
                    hit.postureDamage *= blockPostureMultiplier * 2f; // bloquear desgasta tu postura
                }
            }
            return hit;
        }
    }
}
