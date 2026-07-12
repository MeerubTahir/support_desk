import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(relativeTime);

export function timeAgo(value: string): string {
  return dayjs(value).fromNow();
}

export function fullDateTime(value: string): string {
  return dayjs(value).format("MMM D, YYYY h:mm A");
}
