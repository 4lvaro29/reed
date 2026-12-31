using Game.Combat;
using UnityEngine;
using UnityEngine.AI;

namespace Game.Enemy
{
    public enum EnemyState { Chase, Circle, Windup, Attack, Recover, Staggered, Dead }

    /// <summary>
    /// IA simple por estados + tokens de ataque. Sustituible por Unity Behavior más adelante.
    /// Telegrafía el golpe (Windup) para que el jugador pueda esquivar o hacer parry.
    /// </summary>
    [RequireComponent(typeof(NavMeshAgent), typeof(Damageable))]
    public class EnemyAI : MonoBehaviour
    {
        public Transform target;
        public Animator animator;
        public Hitbox hitbox;
        public AttackData attack;

        public float attackRange = 1.8f;
        public float circleRadius = 4f;
        public float windupTime = 0.5f;
        public float recoverTime = 0.8f;
        public float attackWindow = 0.3f;

        public EnemyState State { get; private set; } = EnemyState.Chase;

        NavMeshAgent _agent;
        Damageable _hp;
        float _stateTime;
        int _circleDir = 1;

        void Awake()
        {
            _agent = GetComponent<NavMeshAgent>();
            _hp = GetComponent<Damageable>();
            _hp.Staggered += () => Set(EnemyState.Staggered);
            _hp.Died += () => { Set(EnemyState.Dead); _agent.enabled = false; hitbox.End(); Release(); };
            _circleDir = Random.value > 0.5f ? 1 : -1;
        }

        void Start()
        {
            if (target == null)
            {
                var p = GameObject.FindWithTag("Player");
                if (p) target = p.transform;
            }
        }

        void OnDestroy() => Release();
        void Release() { if (AttackTokenManager.Instance) AttackTokenManager.Instance.Release(this); }

        void Set(EnemyState s)
        {
            State = s; _stateTime = Time.time;
            if (s != EnemyState.Attack) hitbox.End();
        }

        void Update()
        {
            if (State == EnemyState.Dead || target == null) return;
            float dist = Vector3.Distance(transform.position, target.position);
            float t = Time.time - _stateTime;

            switch (State)
            {
                case EnemyState.Chase:
                    _agent.isStopped = false;
                    _agent.SetDestination(target.position);
                    if (dist <= circleRadius) Set(EnemyState.Circle);
                    break;

                case EnemyState.Circle:
                    Circle(dist);
                    if (AttackTokenManager.Instance == null || AttackTokenManager.Instance.TryRequest(this))
                        if (dist <= attackRange + 0.5f) { Face(); animator?.CrossFade("Windup", 0.1f); Set(EnemyState.Windup); }
                        else _agent.SetDestination(target.position);
                    break;

                case EnemyState.Windup:
                    _agent.isStopped = true; Face();
                    if (t >= windupTime) { animator?.CrossFadeInFixedTime(attack.stateName, attack.crossFade); hitbox.Begin(attack, gameObject); Set(EnemyState.Attack); }
                    break;

                case EnemyState.Attack:
                    if (t >= attackWindow) { hitbox.End(); Release(); Set(EnemyState.Recover); }
                    break;

                case EnemyState.Recover:
                    if (t >= recoverTime) Set(EnemyState.Circle);
                    break;

                case EnemyState.Staggered:
                    _agent.isStopped = true;
                    animator?.CrossFade("Hurt", 0.05f);
                    if (!_hp.IsStaggered) Set(EnemyState.Circle);
                    break;
            }
        }

        void Circle(float dist)
        {
            _agent.isStopped = false;
            var toTarget = target.position - transform.position;
            var side = Vector3.Cross(Vector3.up, toTarget).normalized * _circleDir;
            _agent.SetDestination(transform.position + side * 2f + (dist > circleRadius ? toTarget.normalized : Vector3.zero));
        }

        void Face()
        {
            var d = (target.position - transform.position).normalized; d.y = 0;
            if (d != Vector3.zero) transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(d), 12f * Time.deltaTime);
        }
    }
}
