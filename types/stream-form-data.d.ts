declare module 'stream-form-data' {
  import { Readable } from 'stream';

  export function formDataToStream(formData: FormData): Readable;
}
