using System.Collections.Generic;
using UnityEngine;

namespace Game.Combat
{
    /// <summary>
    /// Pon este script en un hijo (mano/pie/arma) con un Collider (isTrigger) y un Rigidbody kinematic.
    /// El CombatController lo activa/desactiva según la ventana del ataque.
    /// </summary>
    [RequireComponent(typeof(Collider))]
    public class Hitbox : MonoBehaviour
    {
        public LayerMask targetLayers;
        public System.Action<Damageable, HitInfo> OnHitLanded;

        Collider _col;
        AttackData _attack;
        GameObject _owner;
        readonly HashSet<Damageable> _already = new();

        void Awake() { _col = GetComponent<Collider>(); _col.isTrigger = true; _col.enabled = false; }

        public void Begin(AttackData attack, GameObject owner)
        {
            _attack = attack; _owner = owner;
            _already.Clear();
            _col.enabled = true;
        }

        public void End() => _col.enabled = false;

        void OnTriggerEnter(Collider other)
        {
            if (_attack == null || ((1 << other.gameObject.layer) & targetLayers) == 0) return;
            var target = other.GetComponentInParent<Damageable>();
            if (target == null || target.gameObject == _owner || !_already.Add(target)) return;

            var dir = (target.transform.position - _owner.transform.position).WithY(0).normalized;
            var info = new HitInfo
            {
                attacker = _owner,
                damage = _attack.damage,
                postureDamage = _attack.postureDamage,
                knockback = _attack.knockback,
                direction = dir
            };
            target.TakeHit(info);
            OnHitLanded?.Invoke(target, info);
        }
    }

    static class VecExt
    {
        public static Vector3 WithY(this Vector3 v, float y) { v.y = y; return v; }
    }
}
