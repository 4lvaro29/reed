using Game.Combat;
using UnityEngine;
using UnityEngine.InputSystem;

namespace Game.Player
{
    /// <summary>Movimiento relativo a cámara + lectura de input (Input System, sin asset externo).</summary>
    [RequireComponent(typeof(CharacterController), typeof(CombatController))]
    public class PlayerController : MonoBehaviour
    {
        public float moveSpeed = 4.5f;
        public float turnSpeed = 720f;
        public Animator animator;
        public string speedParam = "Speed";

        CharacterController _cc;
        CombatController _combat;
        InputAction _move, _attack, _dodge, _block;

        void Awake()
        {
            _cc = GetComponent<CharacterController>();
            _combat = GetComponent<CombatController>();

            _move = new InputAction("Move", InputActionType.Value);
            _move.AddCompositeBinding("2DVector")
                 .With("Up", "<Keyboard>/w").With("Down", "<Keyboard>/s")
                 .With("Left", "<Keyboard>/a").With("Right", "<Keyboard>/d");
            _move.AddBinding("<Gamepad>/leftStick");

            _attack = new InputAction("Attack", InputActionType.Button);
            _attack.AddBinding("<Mouse>/leftButton"); _attack.AddBinding("<Gamepad>/buttonWest");

            _dodge = new InputAction("Dodge", InputActionType.Button);
            _dodge.AddBinding("<Keyboard>/space"); _dodge.AddBinding("<Gamepad>/buttonSouth");

            _block = new InputAction("Block", InputActionType.Button);
            _block.AddBinding("<Mouse>/rightButton"); _block.AddBinding("<Gamepad>/leftShoulder");

            _attack.performed += _ => _combat.PressAttack();
            _dodge.performed += _ => _combat.PressDodge(WorldMove());
        }

        void OnEnable() { _move.Enable(); _attack.Enable(); _dodge.Enable(); _block.Enable(); }
        void OnDisable() { _move.Disable(); _attack.Disable(); _dodge.Disable(); _block.Disable(); }

        Vector3 WorldMove()
        {
            var i = _move.ReadValue<Vector2>();
            var cam = Camera.main.transform;
            var fwd = Vector3.ProjectOnPlane(cam.forward, Vector3.up).normalized;
            var right = Vector3.ProjectOnPlane(cam.right, Vector3.up).normalized;
            return Vector3.ClampMagnitude(fwd * i.y + right * i.x, 1f);
        }

        void Update()
        {
            _combat.SetBlock(_block.IsPressed());

            // Solo nos movemos libremente en Idle (como Sifu: comprometes el golpe)
            Vector3 dir = Vector3.zero;
            if (_combat.State == CombatState.Idle || _combat.State == CombatState.Blocking)
                dir = WorldMove();

            float speed = _combat.State == CombatState.Blocking ? moveSpeed * 0.4f : moveSpeed;
            _cc.SimpleMove(dir * speed);

            if (dir.sqrMagnitude > 0.01f && _combat.State == CombatState.Idle)
            {
                var target = Quaternion.LookRotation(dir);
                transform.rotation = Quaternion.RotateTowards(transform.rotation, target, turnSpeed * Time.deltaTime);
            }

            if (animator) animator.SetFloat(speedParam, dir.magnitude, 0.1f, Time.deltaTime);
        }
    }
}
