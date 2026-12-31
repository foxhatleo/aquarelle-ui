import { FileButton, Button, type FileButtonProps } from "@aquarelle-ui/react";
const renderTrigger: FileButtonProps["renderTrigger"] = (props) => <Button {...props}>Choose</Button>;
declare const runtime: boolean;
const single = (_value: File) => {};
const many = (_value: File[]) => {};
const both = (_value: File | File[]) => {};
<FileButton renderTrigger={renderTrigger} onPick={(file) => single(file)} />;
<FileButton multiple={false} renderTrigger={renderTrigger} onPick={(file) => single(file)} />;
<FileButton multiple renderTrigger={renderTrigger} onPick={(files) => many(files)} />;
<FileButton multiple={runtime} renderTrigger={renderTrigger} onPick={(files) => both(files)} />;
// @ts-expect-error A dynamic multiple flag cannot promise a single file
<FileButton multiple={runtime} renderTrigger={renderTrigger} onPick={(files) => single(files)} />;
// @ts-expect-error A multiple picker does not deliver a single file
<FileButton multiple renderTrigger={renderTrigger} onPick={single} />;
// @ts-expect-error An explicitly multiple picker must enable the multiple attribute
<FileButton<true> renderTrigger={renderTrigger} onPick={many} />;
