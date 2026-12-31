using UnityEngine;

namespace Game.Combat
{
    public struct HitInfo
    {
        public GameObject attacker;
        public float damage;
        public float postureDamage;
        public float knockback;
        public Vector3 direction;
    }

    public interface IDamageable
    {
        void TakeHit(HitInfo hit);
    }
}
