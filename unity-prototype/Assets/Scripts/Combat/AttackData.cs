using UnityEngine;

namespace Game.Combat
{
    /// <summary>Datos de un golpe. Crea uno por ataque: Create > Combat > Attack Data.</summary>
    [CreateAssetMenu(menuName = "Combat/Attack Data")]
    public class AttackData : ScriptableObject
    {
        [Header("Animación")]
        public string stateName = "Punch1";      // nombre del estado en el Animator
        public float crossFade = 0.08f;

        [Header("Ventanas (normalizedTime 0..1)")]
        [Range(0, 1)] public float activeStart = 0.25f; // hitbox ON
        [Range(0, 1)] public float activeEnd = 0.45f;   // hitbox OFF
        [Range(0, 1)] public float comboOpen = 0.5f;    // desde aquí se acepta el siguiente input
        [Range(0, 1)] public float recoveryEnd = 1f;    // termina la acción

        [Header("Daño")]
        public float damage = 10f;
        public float postureDamage = 15f;
        public float knockback = 2f;

        [Header("Feedback")]
        public float hitStopSeconds = 0.06f;
        public float cameraShake = 0.4f;

        [Header("Combo")]
        public AttackData next;                  // siguiente golpe de la cadena
    }
}
