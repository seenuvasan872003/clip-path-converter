let points = [];
        let segments = [];
        let selectedSegment = -1;
        let draggingPoint = -1;
        let viewboxWidth = 500;
        let viewboxHeight = 500;
        const svgNS = 'http://www.w3.org/2000/svg';

        function convert() {
            const polygonInput = document.getElementById('polygonInput').value.trim();
            const widthInput = document.getElementById('width').value.trim();
            const heightInput = document.getElementById('height').value.trim();
            
            points = polygonInput.split(',').map(p => {
                const coords = p.trim().split(/\s+/);
                return {
                    origX: parseFloat(coords[0]),
                    origY: parseFloat(coords[1])
                };
            });
            
            // Calculate auto dimensions if not provided
            const minX = Math.min(...points.map(p => p.origX));
            const maxX = Math.max(...points.map(p => p.origX));
            const minY = Math.min(...points.map(p => p.origY));
            const maxY = Math.max(...points.map(p => p.origY));
            
            if (widthInput === '') {
                viewboxWidth = Math.ceil((maxX - minX) * 100);
            } else {
                viewboxWidth = parseFloat(widthInput);
            }
            
            if (heightInput === '') {
                viewboxHeight = Math.ceil((maxY - minY) * 100);
            } else {
                viewboxHeight = parseFloat(heightInput);
            }
            
            // Convert percentage to pixels
            points = points.map(p => ({
                x: (p.origX / 100) * viewboxWidth,
                y: (p.origY / 100) * viewboxHeight,
                origX: p.origX,
                origY: p.origY
            }));
            
            segments = points.map((_, i) => ({
                type: 'L', 
                index: i, 
                rx: 20, 
                ry: 20, 
                xAxisRotation: 0, 
                largeArc: 0, 
                sweep: 0
            }));
            
            updatePreview();
            updateSegmentList();
            updateOutput();
        }
        
        function buildPath() {
            if (points.length === 0) return '';
            
            let pathData = `M ${Math.round(points[0].x)} ${Math.round(points[0].y)}`;
            
            for (let i = 0; i < segments.length; i++) {
                const seg = segments[i];
                const nextIdx = (i + 1) % points.length;
                const nextPoint = points[nextIdx];
                
                if (seg.type === 'L') {
                    pathData += ` L ${Math.round(nextPoint.x)} ${Math.round(nextPoint.y)}`;
                } else if (seg.type === 'A') {
                    const rx = seg.rx || 20;
                    const ry = seg.ry || 20;
                    const xAxisRotation = seg.xAxisRotation || 0;
                    const largeArc = seg.largeArc || 0;
                    const sweep = seg.sweep || 0;
                    pathData += ` A ${rx} ${ry} ${xAxisRotation} ${largeArc} ${sweep} ${Math.round(nextPoint.x)} ${Math.round(nextPoint.y)}`;
                }
            }
            
            pathData += ' Z';
            return pathData;
        }
        
        function updateOutput() {
            const pathData = buildPath();
            document.getElementById('pathOutput').value = pathData;
            document.getElementById('cssOutput').value = `-webkit-clip-path: path("${pathData}");\nclip-path: path("${pathData}");`;
        }
        
        function updatePreview() {
            const svg = document.getElementById('previewSvg');
            svg.setAttribute('viewBox', `0 0 ${viewboxWidth} ${viewboxHeight}`);
            svg.setAttribute('width', Math.min(700, viewboxWidth));
            svg.setAttribute('height', Math.min(700, viewboxHeight));
            
            const pathData = buildPath();
            document.getElementById('previewPath').setAttribute('d', pathData);
            
            const pointsGroup = document.getElementById('pointsGroup');
            pointsGroup.innerHTML = '';
            
            points.forEach((point, index) => {
                // Draw circle
                const circle = document.createElementNS(svgNS, 'circle');
                circle.setAttribute('cx', point.x);
                circle.setAttribute('cy', point.y);
                circle.setAttribute('r', 6);
                circle.setAttribute('fill', selectedSegment === index ? '#ff6b6b' : '#2196F3');
                circle.setAttribute('data-index', index);
                circle.style.cursor = 'grab';
                
                circle.addEventListener('mousedown', (e) => startDrag(e, index));
                circle.addEventListener('click', () => selectSegment(index));
                
                pointsGroup.appendChild(circle);
                
                // Add label text inside circle
                const text = document.createElementNS(svgNS, 'text');
                text.setAttribute('class', 'point-label');
                text.setAttribute('x', point.x);
                text.setAttribute('y', point.y);
                text.textContent = `P${index}`;
                pointsGroup.appendChild(text);
            });
        }
        
        function startDrag(e, index) {
            draggingPoint = index;
            const svg = document.getElementById('previewSvg');
            const rect = svg.getBoundingClientRect();
            const viewBox = svg.viewBox.baseVal;
            
            const onMouseMove = (moveE) => {
                const x = (moveE.clientX - rect.left) * (viewBox.width / rect.width);
                const y = (moveE.clientY - rect.top) * (viewBox.height / rect.height);
                
                points[draggingPoint].x = Math.max(0, Math.min(x, viewBox.width));
                points[draggingPoint].y = Math.max(0, Math.min(y, viewBox.height));
                
                updatePreview();
                updateOutput();
                updateSegmentList();
            };
            
            const onMouseUp = () => {
                draggingPoint = -1;
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('mouseup', onMouseUp);
            };
            
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        }
        
        function selectSegment(index) {
            selectedSegment = index;
            updatePreview();
            updateSegmentList();
        }
        
        function toggleSegmentType(index) {
            segments[index].type = segments[index].type === 'L' ? 'A' : 'L';
            updatePreview();
            updateOutput();
            updateSegmentList();
        }
        
        function updateArcParam(index, param, value) {
            segments[index][param] = parseFloat(value) || 0;
            updatePreview();
            updateOutput();
        }
        
        function updateSegmentList() {
            const list = document.getElementById('segmentList');
            list.innerHTML = '';
            
            segments.forEach((seg, i) => {
                const nextIdx = (i + 1) % points.length;
                const item = document.createElement('div');
                item.className = 'segment-item' + (selectedSegment === i ? ' active' : '');
                
                const p1 = points[i];
                const p2 = points[nextIdx];
                
                const header = document.createElement('div');
                header.className = 'segment-header';
                
                const index = document.createElement('div');
                index.className = 'segment-index';
                index.textContent = `P${i}→P${nextIdx}`;
                
                const type = document.createElement('div');
                type.className = `segment-type ${seg.type === 'A' ? 'curve' : ''}`;
                type.textContent = seg.type;
                type.style.cursor = 'pointer';
                type.addEventListener('click', () => toggleSegmentType(i));
                
                const coords = document.createElement('span');
                coords.className = 'segment-coords';
                coords.textContent = `(${p1.x.toFixed(0)}, ${p1.y.toFixed(0)})`;
                
                header.appendChild(index);
                header.appendChild(type);
                header.appendChild(coords);
                item.appendChild(header);
                
                // Add controls for A segments
                if (seg.type === 'A') {
                    const controls = document.createElement('div');
                    controls.className = 'arc-controls';
                    
                    const params = [
                        {name: 'rx', label: 'rx:', value: seg.rx},
                        {name: 'ry', label: 'ry:', value: seg.ry},
                        {name: 'xAxisRotation', label: 'rotation:', value: seg.xAxisRotation},
                        {name: 'largeArc', label: 'large:', value: seg.largeArc},
                        {name: 'sweep', label: 'sweep:', value: seg.sweep}
                    ];
                    
                    params.forEach(param => {
                        const paramDiv = document.createElement('div');
                        paramDiv.className = 'arc-param';
                        
                        const label = document.createElement('div');
                        label.className = 'arc-param-label';
                        label.textContent = param.label;
                        
                        const input = document.createElement('input');
                        input.type = 'number';
                        input.value = param.value;
                        input.step = param.name === 'rx' || param.name === 'ry' ? '1' : '1';
                        input.addEventListener('change', () => updateArcParam(i, param.name, input.value));
                        
                        paramDiv.appendChild(label);
                        paramDiv.appendChild(input);
                        controls.appendChild(paramDiv);
                    });
                    
                    item.appendChild(controls);
                }
                
                item.addEventListener('click', () => selectSegment(i));
                list.appendChild(item);
            });
        }
        
        function copyCSS() {
            document.getElementById('cssOutput').select();
            document.execCommand('copy');
            alert('CSS copied!');
        }
        
        function copyPath() {
            document.getElementById('pathOutput').select();
            document.execCommand('copy');
            alert('Path copied!');
        }
        
        window.addEventListener('load', convert);