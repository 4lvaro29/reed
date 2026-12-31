using System.Collections.Generic;
using UnityEngine;

namespace Game.Enemy
{
    /// <summary>
    /// Solo N enemigos pueden atacar a la vez. El resto rodea al jugador.
    /// Es lo que hace que un combate 1 vs muchos sea legible y justo.
    /// </summary>
    public class AttackTokenManager : MonoBehaviour
    {
        public static AttackTokenManager Instance { get; private set; }
        public int maxAttackers = 2;

        readonly HashSet<EnemyAI> _holders = new();

        void Awake() => Instance = this;

        public bool TryRequest(EnemyAI e)
        {
            if (_holders.Contains(e)) return true;
            if (_holders.Count >= maxAttackers) return false;
            _holders.Add(e);
            return true;
        }

        public void Release(EnemyAI e) => _holders.Remove(e);
    }
}
