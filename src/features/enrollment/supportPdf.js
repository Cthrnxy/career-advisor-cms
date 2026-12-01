import {PDFDocument,StandardFonts} from 'pdf-lib';
export async function fillSupportPdf(kind,schema,values){
 const response=await fetch(`/templates/${kind}-blank.pdf`);if(!response.ok)throw Error('Original template is unavailable.');
 const doc=await PDFDocument.load(await response.arrayBuffer()),form=doc.getForm(),font=await doc.embedFont(StandardFonts.Helvetica);
 for(const f of schema){if(f.type==='Text'){const field=form.getTextField(f.key);field.setText(String(values[f.key]??''));field.setFontSize(f.rect[3]-f.rect[1]>40?9:10)}else if(f.type==='CheckBox'){const field=form.getCheckBox(f.key);values[f.key]?field.check():field.uncheck()}}
 form.updateFieldAppearances(font);return new Blob([await doc.save()],{type:'application/pdf'});
}
export function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
