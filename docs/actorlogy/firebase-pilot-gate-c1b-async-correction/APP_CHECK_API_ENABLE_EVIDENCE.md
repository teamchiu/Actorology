# App Check API Enable Evidence

The request was submitted only after reCAPTCHA Enterprise was confirmed enabled.
One enable POST for `firebaseappcheck.googleapis.com` completed with `done=true`,
no error, and exact `ENABLED` read-back. Failure rollback used one disable POST
and confirmed exact `DISABLED` read-back.
