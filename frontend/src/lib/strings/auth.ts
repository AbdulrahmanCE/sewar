/** A1 — sign in, passwords, invitations, access. ar + en per key. */
const strings = {
  ar: {
    auth_tagline: "تطبيقاتك ووكلاؤك وفريقك، في نظام واحد.",
    auth_rule_len: "٨ أحرف فأكثر", auth_rule_letter: "حرف", auth_rule_number: "رقم", auth_show: "إظهار", auth_hide: "إخفاء", auth_ph_email: "name@company.com", auth_ph_password: "كلمة المرور",
    auth_resend: "إعادة الإرسال", auth_resend_in: "إعادة الإرسال بعد {n} ثانية",
    // bubbles
    bub_signin: "أهلًا بعودتك!", bub_2fa: "نتأكد أنه أنت فقط.", bub_forgot: "لا تقلق، يحدث هذا.", bub_code: "تفقّد بريدك.",
    bub_newpass: "اختر كلمة قوية.", bub_changed: "تم بنجاح!", bub_join: "فريقك بانتظارك!", bub_signedout: "إلى اللقاء!",
    bub_session: "لنسجّل دخولك من جديد.", bub_locked: "لنحلّ هذا معًا.", bub_invexp: "لنحلّ هذا معًا.", bub_noaccess: "لنحلّ هذا معًا.",
    // sign in
    auth_signin_title: "تسجيل الدخول", auth_signin_helper: "ادخل إلى حسابك في سولف فاست.",
    auth_google: "المتابعة عبر جوجل", auth_or: "أو", auth_email: "البريد الإلكتروني", auth_password: "كلمة المرور",
    auth_forgot: "نسيت كلمة المرور؟", auth_keep: "أبقني مسجّلًا", auth_signin_btn: "تسجيل الدخول",
    auth_new_to: "جديد في سولف فاست؟", auth_get_started: "ابدأ الآن",
    auth_bad_credentials: "البريد وكلمة المرور غير متطابقين.", auth_new_here: "جديد هنا؟", auth_no_google: "لا يوجد حساب سولف فاست لحساب جوجل هذا.",
    auth_demo_accounts: "حسابات تجريبية", auth_fill: "تعبئة",
    // two-step
    auth_2fa_title: "تحقّق بخطوتين", auth_2fa_helper: "أرسلنا رمزًا إلى {dest}", auth_use_another: "استخدم طريقة أخرى",
    auth_trust_device: "الوثوق بهذا الجهاز ٣٠ يومًا", auth_verify: "تحقّق", auth_bad_code: "هذا الرمز غير صحيح.",
    // forgot
    auth_forgot_title: "نسيت كلمة المرور", auth_forgot_helper: "أدخل بريدك وسنرسل رمزًا.", auth_send_code: "إرسال الرمز", auth_back_signin: "العودة لتسجيل الدخول",
    auth_code_title: "أدخل الرمز", auth_code_helper: "أدخل الرمز المكوّن من ٦ أرقام الذي أرسلناه.", auth_wrong_email: "بريد خاطئ؟", auth_change_it: "غيّره", auth_continue: "متابعة",
    auth_newpass_title: "كلمة مرور جديدة", auth_newpass_helper: "اختر كلمة مرور قوية.", auth_new_password: "كلمة المرور الجديدة", auth_confirm: "تأكيد كلمة المرور", auth_save_password: "حفظ كلمة المرور", auth_mismatch: "كلمتا المرور غير متطابقتين.",
    auth_changed_title: "تم تغيير كلمة المرور", auth_changed_helper: "يمكنك تسجيل الدخول بكلمة المرور الجديدة.",
    // invite
    auth_join_title: "{inviter} دعاك إلى {company}", auth_join_helper: "أكمل بياناتك للانضمام.", auth_name: "الاسم", auth_create_password: "أنشئ كلمة مرور", auth_join_btn: "انضم إلى {company}", auth_welcome_toast: "مرحبًا بك في {company}",
    auth_invexp_title: "انتهت صلاحية الدعوة", auth_invexp_helper: "اطلب ممّن دعاك إرسال دعوة جديدة.", auth_go_signin: "الذهاب لتسجيل الدخول",
    // signed out / session / locked
    auth_signedout_title: "تم تسجيل خروجك.", auth_signedout_helper: "إلى اللقاء.", auth_signin_again: "تسجيل الدخول من جديد",
    auth_session_title: "انتهت الجلسة", auth_session_helper: "لأمانك، يرجى تسجيل الدخول من جديد.",
    auth_locked_title: "محاولات كثيرة", auth_locked_helper: "حسابك مقفل لمدة ١٥ دقيقة.", auth_reset_pass: "أعد تعيين كلمة المرور",
    // no access
    auth_noaccess_title: "لا تملك صلاحية الوصول إلى {area}.", auth_noaccess_short: "لا صلاحية لـ{area}", auth_request_sent_h: "أُرسل الطلب. سنعلمك عندما يردّ أحد المسؤولين.", auth_go_workspace: "اذهب إلى مساحة العمل", auth_noaccess_helper: "اطلب من مسؤول {company} منحك الصلاحية.", auth_request_access: "طلب صلاحية", auth_go_back: "العودة", auth_access_requested: "أُرسل طلب الصلاحية.",
    pc_two_factor: "التحقق بخطوتين لزينة", pc_two_factor_hint: "يفعّل شاشة التحقق بخطوتين عند تسجيل دخول زينة.", pc_expire_session: "أنهِ الجلسة الآن", pc_open_expired_invite: "افتح دعوة منتهية",
  },
  en: {
    auth_tagline: "Your apps, your agents and your team, in one system.",
    auth_rule_len: "8+ characters", auth_rule_letter: "a letter", auth_rule_number: "a number", auth_show: "Show", auth_hide: "Hide", auth_ph_email: "name@company.com", auth_ph_password: "Your password",
    auth_resend: "Resend", auth_resend_in: "Resend in {n}s",
    bub_signin: "Welcome back!", bub_2fa: "Just making sure it's you.", bub_forgot: "No worries, it happens.", bub_code: "Check your inbox.",
    bub_newpass: "Make it a strong one.", bub_changed: "All set!", bub_join: "Your team is waiting!", bub_signedout: "See you soon!",
    bub_session: "Let's sign you back in.", bub_locked: "Let's sort this out.", bub_invexp: "Let's sort this out.", bub_noaccess: "Let's sort this out.",
    auth_signin_title: "Sign in", auth_signin_helper: "Sign in to your SolvFast account.",
    auth_google: "Continue with Google", auth_or: "or", auth_email: "Email", auth_password: "Password",
    auth_forgot: "Forgot password?", auth_keep: "Keep me signed in", auth_signin_btn: "Sign in",
    auth_new_to: "New to SolvFast?", auth_get_started: "Get started",
    auth_bad_credentials: "That email and password don't match.", auth_new_here: "New here?", auth_no_google: "There's no SolvFast account for this Google account.",
    auth_demo_accounts: "Demo accounts", auth_fill: "Fill",
    auth_2fa_title: "Two-step check", auth_2fa_helper: "We sent a code to {dest}", auth_use_another: "Use another method",
    auth_trust_device: "Trust this device for 30 days", auth_verify: "Verify", auth_bad_code: "That code isn't right.",
    auth_forgot_title: "Forgot password", auth_forgot_helper: "Enter your email and we'll send a code.", auth_send_code: "Send code", auth_back_signin: "Back to sign in",
    auth_code_title: "Enter the code", auth_code_helper: "Enter the 6-digit code we sent.", auth_wrong_email: "Wrong email?", auth_change_it: "Change it", auth_continue: "Continue",
    auth_newpass_title: "New password", auth_newpass_helper: "Choose a strong password.", auth_new_password: "New password", auth_confirm: "Confirm password", auth_save_password: "Save password", auth_mismatch: "The passwords don't match.",
    auth_changed_title: "Password changed", auth_changed_helper: "You can sign in with your new password.",
    auth_join_title: "{inviter} invited you to {company}", auth_join_helper: "Complete your details to join.", auth_name: "Name", auth_create_password: "Create a password", auth_join_btn: "Join {company}", auth_welcome_toast: "Welcome to {company}",
    auth_invexp_title: "Invitation expired", auth_invexp_helper: "Ask the person who invited you to send a new one.", auth_go_signin: "Go to sign in",
    auth_signedout_title: "You're signed out.", auth_signedout_helper: "See you soon.", auth_signin_again: "Sign in again",
    auth_session_title: "Session expired", auth_session_helper: "For your security, please sign in again.",
    auth_locked_title: "Too many attempts", auth_locked_helper: "Your account is locked for 15 minutes.", auth_reset_pass: "Reset your password",
    auth_noaccess_title: "You don't have access to {area}.", auth_noaccess_short: "No access to {area}", auth_request_sent_h: "Request sent. We'll let you know when an admin replies.", auth_go_workspace: "Go to Workspace", auth_noaccess_helper: "Ask an admin of {company} to give you access.", auth_request_access: "Request access", auth_go_back: "Go back", auth_access_requested: "Access request sent.",
    pc_two_factor: "Two-step for Zeina", pc_two_factor_hint: "Turns on the two-step check when Zeina signs in.", pc_expire_session: "Expire the session now", pc_open_expired_invite: "Open an expired invitation",
  },
};
export default strings;
