using System.Collections;
using UnityEngine;

namespace Game.Core
{
    /// <summary>Congela el tiempo unos milisegundos al impactar. Llama HitStop.Do(0.06f).</summary>
    public class HitStop : MonoBehaviour
    {
        static HitStop _inst;
        Coroutine _routine;

        public static void Do(float seconds)
        {
            if (seconds <= 0) return;
            if (_inst == null) _inst = new GameObject("HitStop").AddComponent<HitStop>();
            _inst.Run(seconds);
        }

        void Run(float seconds)
        {
            if (_routine != null) StopCoroutine(_routine);
            _routine = StartCoroutine(Routine(seconds));
        }

        IEnumerator Routine(float seconds)
        {
            Time.timeScale = 0.02f;
            yield return new WaitForSecondsRealtime(seconds);
            Time.timeScale = 1f;
            _routine = null;
        }
    }
}
