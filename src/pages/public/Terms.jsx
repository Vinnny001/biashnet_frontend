import { useEffect } from "react";
import { Button, Stack, Typography } from "@mui/material";
import Card from "../../components/common/Card";

/*
 * The terms live in one place: public/terms-of-service.html, a static
 * page that loads without JavaScript. That's the URL given to Google
 * Play, and keeping a single copy means the app and the store can never
 * show two different sets of terms. Same approach as Privacy.jsx.
 *
 * `replace` rather than a normal navigation, so Back doesn't land on this
 * redirect and bounce the user straight back to the terms.
 */
const TERMS_URL = "/terms-of-service.html";

export default function Terms() {
  useEffect(() => {
    window.location.replace(TERMS_URL);
  }, []);

  return (
    <Stack spacing={2}>
      <Typography variant="h4">Terms of Service</Typography>
      <Card>
        <Stack spacing={1.5} alignItems="flex-start">
          <Typography color="text.secondary">Opening our terms of service…</Typography>
          <Button variant="contained" href={TERMS_URL}>
            Read the terms of service
          </Button>
        </Stack>
      </Card>
    </Stack>
  );
}
