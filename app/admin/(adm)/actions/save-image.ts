'use server';

import fs from 'fs';
import path from 'path';

interface UploadFileProps {
  file: File
  folderName: string
  id: number
}

export const uploadFile = async ({ file, folderName, id }: UploadFileProps) => {
	try {
		// Definir o caminho onde o arquivo será salvo
		console.log('Uploading file');
		const uploadPath = path.join(process.cwd(), 'public', 'uploads', folderName);
		const fileName = `${id}_${file.name}`;
		const fileFullPath = path.join(uploadPath, fileName);

		// Criar a pasta, se não existir
		if (!fs.existsSync(uploadPath)) {
			fs.mkdirSync(uploadPath, { recursive: true });
		}

		// Salvar o arquivo no sistema de arquivos
		fs.writeFileSync(fileFullPath, Buffer.from(await file.arrayBuffer()));

		// Retornar a URL do arquivo
		const fileUrl = `/uploads/${folderName}/${fileName}`;
		return { success: true, fileUrl };
	} catch (error) {
		console.error('Erro ao salvar o arquivo:', error);
		return { success: false, error: 'Erro ao salvar o arquivo' };
	}
};
