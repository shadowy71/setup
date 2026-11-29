-- RSVP rows can contain notes and participant identities. The old attendee
-- policy exposed complete rows to all signed-in users when show_attendees was
-- enabled, and the staff policy granted every event manager platform-wide
-- access. Retain the rows and own-RSVP policies, but restrict cross-user reads.
-- show_attendees is retained for backward compatibility; it no longer grants
-- access to individual registrations.
drop policy event_registrations_select_attendees on public.event_registrations;
drop policy event_registrations_select_staff on public.event_registrations;

create policy event_registrations_select_owner on public.event_registrations
  for select to authenticated
  using (
    public.has_role('super_admin')
    or exists (
      select 1 from public.events e
      where e.id = event_id and e.created_by = public.current_profile_id()
    )
  );
