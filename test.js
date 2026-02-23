function forgotPassword(e) {
    if (e) e.preventDefault();
    Swal.fire({
        title: 'Recuperar Contraseña',
        html: `<div style="text-align:center;margin-bottom:8px;">
            <i class="fas fa-lock" style="font-size:40px;color:#049FD9;margin-bottom:8px;display:block;"></i>
            <p style="font-size:14px;color:#6b7280;line-height:1.5;">Ingresa tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña.</p>
        </div>`,
        input: 'email',
        inputPlaceholder: 'tu@correo.com',
        inputAttributes: { autocomplete: 'email' },
        showCancelButton: true,
        confirmButtonText: 'Enviar enlace',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#049FD9',
        reverseButtons: true,
        preConfirm: (email) => {
            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                Swal.showValidationMessage('Por favor ingresa un correo electrónico válido');
                return false;
            }
            return email;
        }
    }).then(async (result) => {
        if (result.isConfirmed && result.value) {
            Swal.fire({ title: 'Enviando...', allowOutsideClick: false, allowEscapeKey: false, didOpen: () => Swal.showLoading() });
            try {
                await firebase.auth().sendPasswordResetEmail(result.value, {
                    url: window.location.origin + window.location.pathname
                });
                Swal.fire({
                    icon: 'success',
                    title: '¡Correo enviado!',
                    html: `<p style="font-size:15px;color:#374151;">Hemos enviado un enlace de recuperación a<br><strong>${result.value}</strong><br><br>Revisa también tu carpeta de spam.</p>`,
                    confirmButtonColor: '#049FD9',
                    confirmButtonText: 'Entendido'
                });
            } catch (err) {
                // Respuesta genérica para no revelar si el correo existe
                Swal.fire({
                    icon: 'success',
                    title: '¡Correo enviado!',
                    html: `<p style="font-size:15px;color:#374151;">Si existe una cuenta con ese correo, recibirás un enlace en breve.<br><br>Revisa también tu carpeta de spam.</p>`,
                    confirmButtonColor: '#049FD9',
                    confirmButtonText: 'Entendido'
                });
            }
        }
    });
}
