import { redirect } from 'next/navigation'

/** Cleaning tasks now sit in the one chores list; keep old links working. */
export default function CleaningPage() {
  redirect('/home/chores')
}
