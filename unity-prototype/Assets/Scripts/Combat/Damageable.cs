using System;
using UnityEngine;

namespace Game.Combat
{
    /// <summary>Vida + postura (estructura). Postura rota => aturdido y vulnerable.</summary>
    public class Damageable : MonoBehaviour, IDamageable
    {
        public float maxHealth = 100f;
        public float maxPosture = 60f;
        public float postureRecoverPerSecond = 10f;
        public float postureRecoverDelay = 1.5f;
        public float staggerSeconds = 1.5f;
        [Tooltip("Multiplicador de daño con postura rota (remate).")]
        public float brokenDamageMultiplier = 2f;

        public float Health { get; private set; }
        public float Posture { get; private set; }
        public bool IsStaggered { get; private set; }
        public bool IsDead { get; private set; }

        /// <summary>Si es true (bloqueo/esquiva activa), el combat controller reduce el golpe.</summary>
        public Func<HitInfo, HitInfo> hitFilter;

        public event Action<HitInfo> Hit;
        public event Action Staggered;
        public event Action Died;

        float _lastHitTime, _staggerEnd;

        void Awake() => Health = maxHealth;

        void Update()
        {
            if (IsDead) return;
            if (IsStaggered && Time.time >= _staggerEnd) { IsStaggered = false; Posture = 0; }
            if (!IsStaggered && Time.time - _lastHitTime > postureRecoverDelay)
                Posture = Mathf.Max(0, Posture - postureRecoverPerSecond * Time.deltaTime);
        }

        public void TakeHit(HitInfo hit)
        {
            if (IsDead) return;
            if (hitFilter != null) hit = hitFilter(hit);
            _lastHitTime = Time.time;

            float dmg = hit.damage * (IsStaggered ? brokenDamageMultiplier : 1f);
            Health -= dmg;
            Posture += hit.postureDamage;
            Hit?.Invoke(hit);

            if (Health <= 0) { IsDead = true; Died?.Invoke(); return; }

            if (!IsStaggered && Posture >= maxPosture)
            {
                IsStaggered = true;
                _staggerEnd = Time.time + staggerSeconds;
                Staggered?.Invoke();
            }
        }
    }
}
