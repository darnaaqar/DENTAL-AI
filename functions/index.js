/**
 * Firebase Cloud Functions for Dr. Mustafa Al-Rifaie Dental Clinic
 * Listens to Firestore 'Appointments' collection changes and triggers push
 * notifications to both the admin and patient whenever status updates.
 */

const { onDocumentUpdated, onDocumentCreated } = require('firebase-functions/v2/firestore');
const { logger } = require('firebase-functions');
const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.firestore();
const messaging = admin.messaging();

/**
 * 1. onAppointmentStatusUpdated
 * Listens to updates in 'Appointments/{appointmentId}'
 * Sends push notifications to both the user and admin when status changes.
 */
exports.onAppointmentStatusUpdated = onDocumentUpdated(
  'Appointments/{appointmentId}',
  async (event) => {
    const appointmentId = event.params.appointmentId;
    const beforeData = event.data.before ? event.data.before.data() : null;
    const afterData = event.data.after ? event.data.after.data() : null;

    if (!beforeData || !afterData) {
      logger.info(`Appointment ${appointmentId}: no before/after data.`);
      return null;
    }

    const oldStatus = beforeData.status || 'pending';
    const newStatus = afterData.status || 'pending';

    // Only proceed if status actually changed
    if (oldStatus === newStatus) {
      logger.info(`Appointment ${appointmentId} updated, but status unchanged (${newStatus}).`);
      return null;
    }

    logger.info(
      `Appointment ${appointmentId} status changed from "${oldStatus}" to "${newStatus}" for patient "${afterData.patient_name}".`
    );

    const isAr = (afterData.preferred_language || 'ar') === 'ar';
    const patientName = afterData.patient_name || (isAr ? 'عزيزنا المريض' : 'Dear Patient');
    const visitDate = afterData.appointment_date || '';
    const visitTime = afterData.appointment_time || '';
    const serviceName = afterData.service_name || (isAr ? 'استشارة عامة' : 'General Visit');

    // Prepare User Notification Content based on status
    let userTitle = '';
    let userBody = '';

    if (newStatus === 'approved') {
      userTitle = isAr
        ? '✅ تمت الموافقة على موعدك وتأكيده!'
        : '✅ Your Appointment Has Been Approved!';
      userBody = isAr
        ? `مرحباً ${patientName}، تم تأكيد موعدك لـ (${serviceName}) بتاريخ ${visitDate} الساعة ${visitTime} في عيادة د. مصطفى الرفاعي.`
        : `Hello ${patientName}, your visit for (${serviceName}) on ${visitDate} at ${visitTime} is confirmed with Dr. Mustafa Al-Rifaie.`;
    } else if (newStatus === 'cancelled') {
      userTitle = isAr ? '⚠️ تم إلغاء الموعد' : '⚠️ Appointment Cancelled';
      userBody = isAr
        ? `مرحباً ${patientName}، تم إلغاء موعدك بتاريخ ${visitDate}. يمكنك حجز موعد جديد في أي وقت.`
        : `Hello ${patientName}, your appointment on ${visitDate} was cancelled. You may book another visit anytime.`;
    } else if (newStatus === 'completed') {
      userTitle = isAr ? '🌟 شكراً لزيارتك عيادتنا' : '🌟 Thank You For Visiting';
      userBody = isAr
        ? `نتمنى لك دوام الصحة والعافية وابتسامة مشرقة من عيادة د. مصطفى الرفاعي.`
        : `Dr. Mustafa Al-Rifaie Clinic wishes you good health and a bright smile.`;
    } else {
      userTitle = isAr ? 'تحديث على حالة موعدك' : 'Appointment Status Update';
      userBody = isAr
        ? `تم تحديث حالة موعدك إلى: ${newStatus}`
        : `Your appointment status was updated to: ${newStatus}`;
    }

    // Prepare Admin Notification Content
    const adminTitle = `🔔 تحديث حالة موعد: ${patientName}`;
    const adminBody = `تغيرت حالة الموعد إلى [${newStatus.toUpperCase()}] | التاريخ: ${visitDate} ${visitTime} | هاتف: ${afterData.phone || 'غير محدد'}`;

    const sendPromises = [];

    // --- A. SEND PUSH NOTIFICATION TO USER ---
    // 1) Direct device FCM token (if registered)
    if (afterData.fcm_token) {
      const userMessage = {
        token: afterData.fcm_token,
        notification: {
          title: userTitle,
          body: userBody,
        },
        data: {
          appointmentId: String(appointmentId),
          status: String(newStatus),
          date: String(visitDate),
          time: String(visitTime),
          type: 'appointment_status_update',
        },
        android: {
          priority: 'high',
          notification: {
            channelId: 'appointment_alerts',
            sound: 'default',
            icon: 'ic_stat_tooth',
            color: '#14D8FF',
          },
        },
        webpush: {
          notification: {
            icon: '/app-icon.png',
            badge: '/app-icon.png',
          },
        },
      };

      sendPromises.push(
        messaging
          .send(userMessage)
          .then((res) => logger.info(`Sent user push to token: ${res}`))
          .catch((err) => logger.warn(`Failed sending user token push:`, err.message))
      );
    }

    // 2) Topic notification for this appointment (useful for PWA/App listeners without direct token)
    const appointmentTopic = `appointment_${appointmentId}`;
    sendPromises.push(
      messaging
        .send({
          topic: appointmentTopic,
          notification: {
            title: userTitle,
            body: userBody,
          },
          data: {
            appointmentId: String(appointmentId),
            status: String(newStatus),
          },
        })
        .then(() => logger.info(`Broadcast to topic: ${appointmentTopic}`))
        .catch((err) => logger.warn(`Topic broadcast error:`, err.message))
    );

    // --- B. SEND PUSH NOTIFICATION TO ADMIN ---
    const adminTopic = 'admin_appointments';
    sendPromises.push(
      messaging
        .send({
          topic: adminTopic,
          notification: {
            title: adminTitle,
            body: adminBody,
          },
          data: {
            appointmentId: String(appointmentId),
            status: String(newStatus),
            patientName: String(patientName),
            phone: String(afterData.phone || ''),
            type: 'admin_appointment_alert',
          },
          android: {
            priority: 'high',
            notification: {
              channelId: 'admin_alerts',
              sound: 'default',
              color: '#03D4ED',
            },
          },
        })
        .then(() => logger.info(`Broadcast to admin topic: ${adminTopic}`))
        .catch((err) => logger.warn(`Admin topic broadcast error:`, err.message))
    );

    // --- C. LOG NOTIFICATION TO FIRESTORE AUDIT LOG ---
    sendPromises.push(
      db.collection('notifications').add({
        type: 'appointment_status_change',
        appointment_id: appointmentId,
        old_status: oldStatus,
        new_status: newStatus,
        patient_name: patientName,
        phone: afterData.phone || '',
        user_notification: {
          title: userTitle,
          body: userBody,
        },
        admin_notification: {
          title: adminTitle,
          body: adminBody,
        },
        created_at: admin.firestore.FieldValue.serverTimestamp(),
        created_at_iso: new Date().toISOString(),
      })
    );

    await Promise.allSettled(sendPromises);
    return { success: true, appointmentId, newStatus };
  }
);

/**
 * 2. onAppointmentCreated
 * Listens for new appointments created in 'Appointments'
 * Sends an immediate alert to the admin so they can approve or reschedule.
 */
exports.onAppointmentCreated = onDocumentCreated(
  'Appointments/{appointmentId}',
  async (event) => {
    const appointmentId = event.params.appointmentId;
    const data = event.data ? event.data.data() : null;

    if (!data) return null;

    logger.info(`New appointment created: ${appointmentId} for ${data.patient_name}`);

    const adminTitle = '📅 حجز موعد جديد في العيادة';
    const adminBody = `مريض جديد: ${data.patient_name || 'غير معروف'} | الموعد: ${data.appointment_date} ${data.appointment_time} | الخدمة: ${data.service_name || 'استشارة'} | الهاتف: ${data.phone || ''}`;

    const adminTopic = 'admin_appointments';

    try {
      await messaging.send({
        topic: adminTopic,
        notification: {
          title: adminTitle,
          body: adminBody,
        },
        data: {
          appointmentId: String(appointmentId),
          type: 'new_appointment_booking',
        },
      });
    } catch (err) {
      logger.warn(`Could not send new appointment admin notification:`, err.message);
    }

    try {
      await db.collection('notifications').add({
        type: 'new_appointment',
        appointment_id: appointmentId,
        patient_name: data.patient_name || '',
        phone: data.phone || '',
        status: data.status || 'pending',
        created_at: admin.firestore.FieldValue.serverTimestamp(),
        created_at_iso: new Date().toISOString(),
      });
    } catch (err) {
      logger.warn(`Could not log new appointment:`, err.message);
    }

    return null;
  }
);
