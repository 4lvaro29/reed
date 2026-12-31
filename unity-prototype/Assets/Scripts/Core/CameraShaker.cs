using UnityEngine;

namespace Game.Core
{
    /// <summary>
    /// Sacudida de cámara sencilla. Con Cinemachine 3 puedes sustituir el cuerpo de Shake()
    /// por CinemachineImpulseSource.GenerateImpulse(force).
    /// </summary>
    public class CameraShaker : MonoBehaviour
    {
        static CameraShaker _inst;
        float _power;
        Vector3 _basePos;

        public static void Shake(float power)
        {
            if (power <= 0) return;
            if (_inst == null)
            {
                var cam = Camera.main;
                if (cam == null) return;
                _inst = cam.gameObject.AddComponent<CameraShaker>();
            }
            _inst._power = Mathf.Max(_inst._power, power);
        }

        void LateUpdate()
        {
            if (_power <= 0.001f) { _power = 0; return; }
            transform.position += Random.insideUnitSphere * (_power * 0.05f);
            _power = Mathf.MoveTowards(_power, 0, Time.unscaledDeltaTime * 3f);
        }
    }
}
