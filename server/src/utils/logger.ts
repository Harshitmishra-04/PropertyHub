type LogFields = Record<string, string | number | boolean | null | undefined>;

function write(level: "info" | "error", event: string, fields: LogFields = {}): void {
  const record = { time: new Date().toISOString(), level, event, ...fields };
  const line = JSON.stringify(record);
  if (level === "error") console.error(line);
  else console.log(line);
}

export const logger = {
  info: (event: string, fields?: LogFields) => write("info", event, fields),
  error: (event: string, fields?: LogFields) => write("error", event, fields),
};
